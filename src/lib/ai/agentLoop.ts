import type { AIToolUseBlock } from '../../types/electron';
import { executeExplorationTool } from './explorationTools';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface AgentLoopCallbacks {
  onTurnStart?: (turnNumber: number) => void;
  onChunk?: (text: string) => void;
  onToolCall?: (name: string, input: Record<string, unknown>) => void;
  onToolResult?: (name: string, resultPreview: string) => void;
  onComplete?: (result: AgentLoopResult) => void;
  onError?: (error: string) => void;
}

export interface AgentLoopResult {
  /** If an output tool was called, this contains the YAML */
  yaml?: string;
  /** The output tool name that produced the YAML */
  outputTool?: string;
  /** Summary from the output tool */
  summary?: string;
  /** Any text the AI produced (final assistant message) */
  text: string;
  /** Total turns taken */
  turns: number;
}

export interface AgentLoopOptions {
  systemPrompt: string;
  userMessage: string;
  tools: Array<{ name: string; description: string; input_schema: Record<string, unknown> }>;
  /** Names of tools that produce final output (loop stops when one is called) */
  outputToolNames: string[];
  /** Base path for filesystem exploration tools */
  basePath: string;
  /** Max turns before stopping (default 25) */
  maxTurns?: number;
  /** API key override */
  apiKey?: string;
  /** Max tokens per turn */
  maxTokens?: number;
  /** AI provider */
  provider?: 'anthropic' | 'google';
}

// ─── Agent loop ─────────────────────────────────────────────────────────────

let loopCounter = 0;

/**
 * Multi-turn agentic loop. Sends messages to AI, executes exploration tool
 * calls, feeds results back, and repeats until an output tool is called or
 * the AI finishes with text only.
 *
 * Returns a promise that resolves with the final result.
 * Call the returned cancel function to abort.
 */
export function startAgentLoop(
  opts: AgentLoopOptions,
  callbacks: AgentLoopCallbacks,
): { promise: Promise<AgentLoopResult>; cancel: () => void } {
  const api = window.electronAPI;
  if (!api) {
    const err = 'Electron API not available';
    callbacks.onError?.(err);
    return {
      promise: Promise.reject(new Error(err)),
      cancel: () => {},
    };
  }

  const maxTurns = opts.maxTurns ?? 25;
  let cancelled = false;
  let currentRequestId: string | null = null;

  const cancel = () => {
    cancelled = true;
    if (currentRequestId) {
      api.ai.cancel(currentRequestId);
    }
  };

  const promise = (async (): Promise<AgentLoopResult> => {
    // Build the conversation messages
    const messages: Array<{ role: 'user' | 'assistant'; content: string | Array<unknown> }> = [
      { role: 'user', content: opts.userMessage },
    ];

    let totalText = '';
    let turn = 0;

    while (turn < maxTurns && !cancelled) {
      turn++;
      callbacks.onTurnStart?.(turn);

      const requestId = `agent-loop-${++loopCounter}-turn-${turn}-${Date.now()}`;
      currentRequestId = requestId;

      // On the last few turns, nudge AI to produce output
      let turnMessages = messages;
      if (turn >= maxTurns - 2 && turn > 3) {
        const nudge = `You are running low on turns (turn ${turn} of ${maxTurns}). You MUST call ${opts.outputToolNames.join(' or ')} on this turn with whatever you have so far. Do not make any more exploration tool calls.`;
        turnMessages = [
          ...messages,
          { role: 'user' as const, content: nudge },
        ];
      }

      // Run one AI turn and collect tool uses + text
      const turnResult = await runOneTurn(api, requestId, {
        messages: turnMessages,
        systemPrompt: opts.systemPrompt,
        tools: opts.tools,
        apiKey: opts.apiKey,
        maxTokens: opts.maxTokens ?? 16384,
        provider: opts.provider,
      }, callbacks);

      if (cancelled) break;

      totalText += turnResult.text;

      // Check if an output tool was called
      const outputCall = turnResult.toolUses.find((t) =>
        opts.outputToolNames.includes(t.name),
      );

      if (outputCall) {
        const input = outputCall.input as Record<string, unknown>;
        const result: AgentLoopResult = {
          yaml: input.yaml as string,
          outputTool: outputCall.name,
          summary: input.summary as string,
          text: totalText,
          turns: turn,
        };
        callbacks.onComplete?.(result);
        return result;
      }

      // If there were exploration tool calls, execute them and continue
      const explorationCalls = turnResult.toolUses.filter(
        (t) => !opts.outputToolNames.includes(t.name),
      );

      if (explorationCalls.length === 0) {
        // No tool calls — try to extract YAML from text as fallback
        const extractedYaml = tryExtractYaml(totalText, opts.outputToolNames);
        if (extractedYaml) {
          const result: AgentLoopResult = {
            yaml: extractedYaml,
            text: totalText,
            turns: turn,
          };
          callbacks.onComplete?.(result);
          return result;
        }

        // AI is done with text only, no YAML found
        const result: AgentLoopResult = {
          text: totalText,
          turns: turn,
        };
        callbacks.onComplete?.(result);
        return result;
      }

      // Execute exploration tools and build tool_result messages
      // Build assistant content blocks (text + tool_use blocks)
      const assistantContent: Array<unknown> = [];
      if (turnResult.text) {
        assistantContent.push({ type: 'text', text: turnResult.text });
      }
      for (const toolUse of turnResult.toolUses) {
        assistantContent.push({
          type: 'tool_use',
          id: toolUse.id,
          name: toolUse.name,
          input: toolUse.input,
        });
      }

      // Add assistant message with tool uses
      messages.push({ role: 'assistant', content: assistantContent });

      // Execute tools and build user message with tool_result blocks
      const toolResults: Array<unknown> = [];
      for (const toolUse of explorationCalls) {
        if (cancelled) break;

        callbacks.onToolCall?.(toolUse.name, toolUse.input);

        try {
          const result = await executeExplorationTool(toolUse, opts.basePath);
          const preview = result.length > 200 ? result.slice(0, 200) + '...' : result;
          callbacks.onToolResult?.(toolUse.name, preview);

          toolResults.push({
            type: 'tool_result',
            tool_use_id: toolUse.id,
            content: result,
          });
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : String(err);
          callbacks.onToolResult?.(toolUse.name, `Error: ${errMsg}`);

          toolResults.push({
            type: 'tool_result',
            tool_use_id: toolUse.id,
            content: `Error: ${errMsg}`,
            is_error: true,
          });
        }
      }

      if (cancelled) break;

      // Add tool results as a user message
      messages.push({ role: 'user', content: toolResults });
    }

    // If we got here, we either hit max turns or were cancelled
    if (cancelled) {
      throw new Error('Agent loop cancelled');
    }

    // Try to extract YAML from text as a last resort
    const extractedYaml = tryExtractYaml(totalText, opts.outputToolNames);
    const result: AgentLoopResult = {
      yaml: extractedYaml || undefined,
      text: totalText + '\n\n(Reached maximum turns limit)',
      turns: turn,
    };
    callbacks.onComplete?.(result);
    return result;
  })();

  return { promise, cancel };
}

// ─── YAML extraction fallback ───────────────────────────────────────────────

/**
 * Try to extract YAML from the AI's text output when it didn't use the output tool.
 * Looks for ```yaml fenced blocks or content that starts with archigraph:/version:/layers:.
 */
function tryExtractYaml(text: string, _outputToolNames: string[]): string | null {
  // Try fenced YAML blocks (```yaml ... ```)
  const fencedMatch = text.match(/```ya?ml\s*\n([\s\S]*?)```/);
  if (fencedMatch?.[1]) {
    const yaml = fencedMatch[1].trim();
    // Sanity check: looks like an archigraph or schema
    if (yaml.includes('archigraph:') || yaml.includes('layers:') || yaml.includes('nodeKinds:')) {
      return yaml;
    }
  }

  // Try to find a large YAML block starting with archigraph: or layers:
  const lines = text.split('\n');
  let yamlStart = -1;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trimStart();
    if (trimmed.startsWith('archigraph:') || trimmed.startsWith('version:') || trimmed.startsWith('layers:')) {
      yamlStart = i;
      break;
    }
  }

  if (yamlStart >= 0) {
    // Take everything from yamlStart to the end (or next non-YAML block)
    const yamlLines = lines.slice(yamlStart);
    const yaml = yamlLines.join('\n').trim();
    if (yaml.length > 100) {
      return yaml;
    }
  }

  return null;
}

// ─── Single turn helper ─────────────────────────────────────────────────────

interface TurnResult {
  text: string;
  toolUses: AIToolUseBlock[];
}

function runOneTurn(
  api: NonNullable<typeof window.electronAPI>,
  requestId: string,
  opts: {
    messages: Array<{ role: 'user' | 'assistant'; content: string | Array<unknown> }>;
    systemPrompt: string;
    tools: Array<{ name: string; description: string; input_schema: Record<string, unknown> }>;
    apiKey?: string;
    maxTokens: number;
    provider?: 'anthropic' | 'google';
  },
  callbacks: AgentLoopCallbacks,
): Promise<TurnResult> {
  return new Promise((resolve, reject) => {
    let text = '';
    const toolUses: AIToolUseBlock[] = [];

    const cleanupChunk = api.ai.onChunk(requestId, (chunk) => {
      text += chunk;
      callbacks.onChunk?.(chunk);
    });

    const cleanupToolUse = api.ai.onToolUse(requestId, (tool) => {
      toolUses.push(tool);
    });

    const cleanupDone = api.ai.onDone(requestId, () => {
      cleanup();
      resolve({ text, toolUses });
    });

    const cleanupError = api.ai.onError(requestId, (error) => {
      cleanup();
      callbacks.onError?.(error);
      reject(new Error(error));
    });

    function cleanup() {
      cleanupChunk();
      cleanupToolUse();
      cleanupDone();
      cleanupError();
    }

    api.ai.chat({
      messages: opts.messages,
      systemPrompt: opts.systemPrompt,
      tools: opts.tools,
      requestId,
      apiKey: opts.apiKey,
      maxTokens: opts.maxTokens,
      provider: opts.provider,
    }).catch((err) => {
      cleanup();
      reject(err);
    });
  });
}
