import { ipcMain, app, dialog, BrowserWindow } from 'electron';
import { spawn, type ChildProcess } from 'child_process';
import * as pty from 'node-pty';
import * as fs from 'fs/promises';
import { watch, type FSWatcher } from 'fs';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenAI } from '@google/genai';

const activeProcesses = new Map<string, ChildProcess>();
const activePtys = new Map<string, pty.IPty>();
const activeAIRequests = new Map<string, AbortController>();
const activeWatchers = new Map<string, FSWatcher>();

export function registerIpcHandlers(): void {
  ipcMain.handle('app:getInfo', () => ({
    version: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
    electronVersion: process.versions.electron,
    chromeVersion: process.versions.chrome,
    nodeVersion: process.versions.node,
  }));

  ipcMain.handle(
    'shell:execute',
    (event, opts: { command: string; args: string[]; cwd?: string; id: string }) => {
      const { command, args, cwd, id } = opts;

      const child = spawn(command, args, {
        cwd: cwd || app.getPath('home'),
        shell: true,
        env: { ...process.env },
      });

      activeProcesses.set(id, child);

      child.stdout?.on('data', (data: Buffer) => {
        event.sender.send(`shell:stdout:${id}`, data.toString());
      });

      child.stderr?.on('data', (data: Buffer) => {
        event.sender.send(`shell:stderr:${id}`, data.toString());
      });

      child.on('close', (code) => {
        activeProcesses.delete(id);
        event.sender.send(`shell:exit:${id}`, code);
      });

      child.on('error', (err) => {
        activeProcesses.delete(id);
        event.sender.send(`shell:stderr:${id}`, err.message);
        event.sender.send(`shell:exit:${id}`, 1);
      });

      return { pid: child.pid };
    },
  );

  ipcMain.handle('shell:write', (_event, opts: { id: string; data: string }) => {
    const child = activeProcesses.get(opts.id);
    if (child?.stdin?.writable) {
      child.stdin.write(opts.data);
      return true;
    }
    return false;
  });

  ipcMain.handle('shell:kill', (_event, id: string) => {
    const child = activeProcesses.get(id);
    if (child) {
      child.kill();
      activeProcesses.delete(id);
      return true;
    }
    return false;
  });

  // PTY-based handlers for interactive CLI sessions
  ipcMain.handle(
    'pty:spawn',
    (event, opts: { command: string; args: string[]; cwd?: string; id: string; cols?: number; rows?: number }) => {
      const { command, args, cwd, id, cols, rows } = opts;

      try {
        const term = pty.spawn(command, args, {
          name: 'xterm-256color',
          cols: cols || 120,
          rows: rows || 30,
          cwd: cwd || app.getPath('home'),
          env: { ...process.env, TERM: 'xterm-256color' } as Record<string, string>,
        });

        activePtys.set(id, term);

        term.onData((data: string) => {
          if (!event.sender.isDestroyed()) {
            event.sender.send(`pty:data:${id}`, data);
          }
        });

        term.onExit(({ exitCode }) => {
          activePtys.delete(id);
          if (!event.sender.isDestroyed()) {
            event.sender.send(`pty:exit:${id}`, exitCode);
          }
        });

        return { pid: term.pid };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        event.sender.send(`pty:data:${id}`, `Failed to spawn PTY: ${message}\r\n`);
        event.sender.send(`pty:exit:${id}`, 1);
        return { pid: undefined };
      }
    },
  );

  ipcMain.handle('pty:write', (_event, opts: { id: string; data: string }) => {
    const term = activePtys.get(opts.id);
    if (term) {
      term.write(opts.data);
      return true;
    }
    return false;
  });

  ipcMain.handle('pty:resize', (_event, opts: { id: string; cols: number; rows: number }) => {
    const term = activePtys.get(opts.id);
    if (term) {
      term.resize(opts.cols, opts.rows);
      return true;
    }
    return false;
  });

  ipcMain.handle('pty:kill', (_event, id: string) => {
    const term = activePtys.get(id);
    if (term) {
      term.kill();
      activePtys.delete(id);
      return true;
    }
    return false;
  });

  // File system handlers
  ipcMain.handle('fs:readFile', async (_event, filePath: string) => {
    return fs.readFile(filePath, 'utf-8');
  });

  ipcMain.handle('fs:writeFile', async (_event, filePath: string, content: string) => {
    await fs.writeFile(filePath, content, 'utf-8');
  });

  ipcMain.handle('fs:mkdir', async (_event, dirPath: string) => {
    await fs.mkdir(dirPath, { recursive: true });
  });

  ipcMain.handle('fs:exists', async (_event, filePath: string) => {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('fs:watch', (event, opts: { filePath: string; id: string }) => {
    const { filePath, id } = opts;

    // Clean up any existing watcher with this id
    const existing = activeWatchers.get(id);
    if (existing) {
      existing.close();
      activeWatchers.delete(id);
    }

    try {
      const watcher = watch(filePath, { persistent: false }, (eventType) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send(`fs:change:${id}`, eventType);
        }
      });

      watcher.on('error', () => {
        activeWatchers.delete(id);
      });

      activeWatchers.set(id, watcher);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('fs:unwatch', (_event, id: string) => {
    const watcher = activeWatchers.get(id);
    if (watcher) {
      watcher.close();
      activeWatchers.delete(id);
      return true;
    }
    return false;
  });

  ipcMain.handle('dialog:openDirectory', async () => {
    const win = BrowserWindow.getFocusedWindow();
    if (!win) return null;
    const result = await dialog.showOpenDialog(win, {
      properties: ['openDirectory', 'createDirectory'],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  // AI chat handlers
  ipcMain.handle(
    'ai:chat',
    async (
      event,
      opts: {
        messages: Array<{ role: string; content: string | Array<unknown> }>;
        systemPrompt: string;
        tools: Array<{ name: string; description: string; input_schema: Record<string, unknown> }>;
        requestId: string;
        apiKey?: string;
        model?: string;
        maxTokens?: number;
        provider?: 'anthropic' | 'google';
        thinking?: boolean;
        thinkingBudget?: number;
      },
    ) => {
      const provider = opts.provider || 'anthropic';

      if (provider === 'google') {
        await handleGeminiChat(event, opts);
      } else {
        await handleAnthropicChat(event, opts);
      }
    },
  );

  ipcMain.handle('ai:cancel', (_event, requestId: string) => {
    const controller = activeAIRequests.get(requestId);
    if (controller) {
      controller.abort();
      activeAIRequests.delete(requestId);
      return true;
    }
    return false;
  });
}

// ─── Anthropic handler ───────────────────────────────────────────────────────

async function handleAnthropicChat(
  event: Electron.IpcMainInvokeEvent,
  opts: {
    messages: Array<{ role: string; content: string | Array<unknown> }>;
    systemPrompt: string;
    tools: Array<{ name: string; description: string; input_schema: Record<string, unknown> }>;
    requestId: string;
    apiKey?: string;
    model?: string;
    maxTokens?: number;
    thinking?: boolean;
    thinkingBudget?: number;
  },
): Promise<void> {
  const { messages, systemPrompt, tools, requestId, model, maxTokens } = opts;
  const apiKey = opts.apiKey || process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    event.sender.send(`ai:error:${requestId}`, 'Anthropic API key not configured. Set it in Settings or as the ANTHROPIC_API_KEY environment variable.');
    return;
  }

  const timeoutMs = (opts.maxTokens || 32768) > 16384 ? 600000 : 300000;
  const client = new Anthropic({ apiKey, timeout: timeoutMs });
  const controller = new AbortController();
  activeAIRequests.set(requestId, controller);

  try {
    const requestParams: Record<string, unknown> = {
      model: model || 'claude-sonnet-4-5-20250929',
      max_tokens: maxTokens || 32768,
      system: systemPrompt,
      messages: messages as Anthropic.MessageParam[],
      tools: tools as Anthropic.Tool[],
    };

    if (opts.thinking) {
      const budgetTokens = opts.thinkingBudget || 10000;
      requestParams.thinking = { type: 'enabled', budget_tokens: budgetTokens };
      requestParams.temperature = 1; // required for thinking mode
    }

    const stream = client.messages.stream(
      requestParams as Anthropic.MessageCreateParams,
      { signal: controller.signal },
    );

    stream.on('message', () => {
      if (!event.sender.isDestroyed()) {
        event.sender.send(`ai:status:${requestId}`, 'thinking');
      }
    });

    stream.on('text', (text) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send(`ai:chunk:${requestId}`, text);
      }
    });

    stream.on('contentBlock', (block) => {
      if (block.type === 'tool_use' && !event.sender.isDestroyed()) {
        event.sender.send(`ai:tool_use:${requestId}`, {
          id: block.id,
          name: block.name,
          input: block.input,
        });
      }
    });

    const finalMessage = await stream.finalMessage();

    if (!event.sender.isDestroyed()) {
      event.sender.send(`ai:done:${requestId}`, {
        stopReason: finalMessage.stop_reason,
        usage: {
          inputTokens: finalMessage.usage.input_tokens,
          outputTokens: finalMessage.usage.output_tokens,
        },
      });
    }
  } catch (err) {
    if (!event.sender.isDestroyed()) {
      const message = err instanceof Error ? err.message : String(err);
      if (!message.includes('aborted')) {
        event.sender.send(`ai:error:${requestId}`, message);
      }
    }
  } finally {
    activeAIRequests.delete(requestId);
  }
}

// ─── Gemini handler ──────────────────────────────────────────────────────────

/** Convert Anthropic-format messages to Gemini Content[] format */
function convertMessagesToGemini(
  messages: Array<{ role: string; content: string | Array<unknown> }>,
): Array<{ role: string; parts: Array<Record<string, unknown>> }> {
  const result: Array<{ role: string; parts: Array<Record<string, unknown>> }> = [];

  for (const msg of messages) {
    const role = msg.role === 'assistant' ? 'model' : 'user';
    const parts: Array<Record<string, unknown>> = [];

    if (typeof msg.content === 'string') {
      parts.push({ text: msg.content });
    } else if (Array.isArray(msg.content)) {
      for (const block of msg.content) {
        const b = block as Record<string, unknown>;
        if (b.type === 'text') {
          parts.push({ text: b.text as string });
        } else if (b.type === 'tool_use') {
          parts.push({
            functionCall: {
              name: b.name as string,
              args: b.input as Record<string, unknown>,
            },
          });
        } else if (b.type === 'tool_result') {
          // Find the tool name from the previous assistant message
          const toolName = findToolName(messages, b.tool_use_id as string);
          parts.push({
            functionResponse: {
              name: toolName || 'unknown_tool',
              response: { result: b.content as string },
            },
          });
        }
      }
    }

    if (parts.length > 0) {
      result.push({ role, parts });
    }
  }

  return result;
}

/** Find the tool name for a given tool_use_id by scanning previous messages */
function findToolName(
  messages: Array<{ role: string; content: string | Array<unknown> }>,
  toolUseId: string,
): string | null {
  for (const msg of messages) {
    if (Array.isArray(msg.content)) {
      for (const block of msg.content) {
        const b = block as Record<string, unknown>;
        if (b.type === 'tool_use' && b.id === toolUseId) {
          return b.name as string;
        }
      }
    }
  }
  return null;
}

/** Strip JSON Schema fields unsupported by Gemini from a schema object */
function stripUnsupportedSchemaFields(schema: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const unsupported = new Set(['additionalProperties', '$schema', '$id', '$ref', '$defs', 'definitions', 'default']);

  for (const [key, value] of Object.entries(schema)) {
    if (unsupported.has(key)) continue;

    if (key === 'properties' && typeof value === 'object' && value !== null) {
      const props: Record<string, unknown> = {};
      for (const [propKey, propValue] of Object.entries(value as Record<string, unknown>)) {
        if (typeof propValue === 'object' && propValue !== null) {
          props[propKey] = stripUnsupportedSchemaFields(propValue as Record<string, unknown>);
        } else {
          props[propKey] = propValue;
        }
      }
      result[key] = props;
    } else if (key === 'items' && typeof value === 'object' && value !== null) {
      result[key] = stripUnsupportedSchemaFields(value as Record<string, unknown>);
    } else {
      result[key] = value;
    }
  }

  return result;
}

/** Convert Anthropic tool definitions to Gemini functionDeclarations */
function convertToolsToGemini(
  tools: Array<{ name: string; description: string; input_schema: Record<string, unknown> }>,
): Array<{ functionDeclarations: Array<Record<string, unknown>> }> {
  if (tools.length === 0) return [];

  const declarations = tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    parameters: stripUnsupportedSchemaFields(tool.input_schema),
  }));

  return [{ functionDeclarations: declarations }];
}

let geminiToolUseCounter = 0;

async function handleGeminiChat(
  event: Electron.IpcMainInvokeEvent,
  opts: {
    messages: Array<{ role: string; content: string | Array<unknown> }>;
    systemPrompt: string;
    tools: Array<{ name: string; description: string; input_schema: Record<string, unknown> }>;
    requestId: string;
    apiKey?: string;
    model?: string;
    maxTokens?: number;
    thinking?: boolean;
    thinkingBudget?: number;
  },
): Promise<void> {
  const { messages, systemPrompt, tools, requestId, model, maxTokens } = opts;
  const apiKey = opts.apiKey || process.env.GOOGLE_API_KEY;

  if (!apiKey) {
    event.sender.send(`ai:error:${requestId}`, 'Google API key not configured. Set it in Settings or as the GOOGLE_API_KEY environment variable.');
    return;
  }

  const controller = new AbortController();
  activeAIRequests.set(requestId, controller);

  try {
    const genAI = new GoogleGenAI({ apiKey });

    const geminiMessages = convertMessagesToGemini(messages);
    const geminiTools = convertToolsToGemini(tools);

    if (!event.sender.isDestroyed()) {
      event.sender.send(`ai:status:${requestId}`, 'thinking');
    }

    const config: Record<string, unknown> = {
      systemInstruction: systemPrompt,
      maxOutputTokens: maxTokens || 32768,
      tools: geminiTools.length > 0 ? geminiTools : undefined,
    };

    if (opts.thinking) {
      config.thinkingConfig = { thinkingBudget: opts.thinkingBudget || 10000 };
    }

    const response = await genAI.models.generateContentStream({
      model: model || 'gemini-2.5-flash',
      contents: geminiMessages,
      config,
    });

    let totalText = '';
    let inputTokens = 0;
    let outputTokens = 0;
    const collectedToolCalls: Array<{ name: string; args: Record<string, unknown> }> = [];

    for await (const chunk of response) {
      if (controller.signal.aborted) break;
      if (event.sender.isDestroyed()) break;

      // Process usage metadata if available
      if (chunk.usageMetadata) {
        inputTokens = chunk.usageMetadata.promptTokenCount || 0;
        outputTokens = chunk.usageMetadata.candidatesTokenCount || 0;
      }

      if (!chunk.candidates || chunk.candidates.length === 0) continue;

      const candidate = chunk.candidates[0];
      if (!candidate.content?.parts) continue;

      for (const part of candidate.content.parts) {
        const p = part as Record<string, unknown>;

        if (p.text && typeof p.text === 'string') {
          totalText += p.text;
          if (!event.sender.isDestroyed()) {
            event.sender.send(`ai:chunk:${requestId}`, p.text);
          }
        }

        if (p.functionCall) {
          const fc = p.functionCall as { name: string; args: Record<string, unknown> };
          collectedToolCalls.push(fc);
        }
      }
    }

    if (controller.signal.aborted || event.sender.isDestroyed()) return;

    // Emit tool uses after streaming completes (Gemini sends them inline)
    for (const fc of collectedToolCalls) {
      if (!event.sender.isDestroyed()) {
        event.sender.send(`ai:tool_use:${requestId}`, {
          id: `gemini-tu-${++geminiToolUseCounter}`,
          name: fc.name,
          input: fc.args || {},
        });
      }
    }

    // Determine stop reason
    let stopReason = 'end_turn';
    if (collectedToolCalls.length > 0) {
      stopReason = 'tool_use';
    }

    if (!event.sender.isDestroyed()) {
      event.sender.send(`ai:done:${requestId}`, {
        stopReason,
        usage: { inputTokens, outputTokens },
      });
    }
  } catch (err) {
    if (!event.sender.isDestroyed()) {
      const message = err instanceof Error ? err.message : String(err);
      if (!message.includes('aborted') && !message.includes('ABORT')) {
        event.sender.send(`ai:error:${requestId}`, message);
      }
    }
  } finally {
    activeAIRequests.delete(requestId);
  }
}

export function cleanupProcesses(): void {
  for (const [id, child] of activeProcesses) {
    child.kill();
    activeProcesses.delete(id);
  }
  for (const [id, term] of activePtys) {
    term.kill();
    activePtys.delete(id);
  }
  for (const [id, watcher] of activeWatchers) {
    watcher.close();
    activeWatchers.delete(id);
  }
}
