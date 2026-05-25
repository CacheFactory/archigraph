import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, Square, Trash2, Sparkles, Check, AlertCircle } from 'lucide-react';
import { create } from 'zustand';
import * as yaml from 'js-yaml';
import { useAgentsStore } from '../../stores/agentsStore';
import { useSettingsStore } from '../../stores';
import { applyOperations } from '../../lib/ai/operations';
import type { EditOperation } from '../../lib/ai/operations';
import type { AgentWorkflow } from '../../types/agents';

// ─── Mini chat store for agents context ────────────────────────────────────

interface AgentToolUse {
  id: string;
  name: string;
  summary: string;
  status: 'applied' | 'error';
  errors?: string[];
}

interface AgentChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolUses?: AgentToolUse[];
  timestamp: number;
}

interface AgentChatState {
  messages: AgentChatMessage[];
  isStreaming: boolean;
  currentStreamText: string;
  currentRequestId: string | null;
  currentToolUses: AgentToolUse[];
  panelOpen: boolean;
  togglePanel: () => void;
  closePanel: () => void;
  clearMessages: () => void;
  cancelStream: () => void;
  sendMessage: (text: string, workflow: AgentWorkflow) => Promise<void>;
}

let agentReqCounter = 0;

const AGENTS_SYSTEM_PROMPT = `You are an expert multi-agent system designer. You help users design agent workflow pipelines by configuring agents and their connections.

Use the edit_workflow tool to make changes. Prefer it over update_workflow for all but full rewrites.

PATH SYNTAX for edit_workflow:
- Add an agent:   op="add",  path="agents",              value={id, name, role, ...}
- Edit agent:     op="set",  path="agents[id=agent.foo].name", value="New Name"
- Remove agent:   op="remove", path="agents[id=agent.foo]"
- Add an edge:    op="add",  path="edges",               value={from, to, condition, label}
- Edit edge:      op="set",  path="edges[from=agent.a,to=agent.b].condition", value="qa_failed"
- Remove edge:    op="remove", path="edges[from=agent.a,to=agent.b]"

Agent IDs must be prefixed with "agent." and use kebab-case (e.g. agent.builder, agent.qa-reviewer).

AgentNode fields: id (string, required), name (string, required), role (product|engineer|qa|analyst|reviewer|orchestrator), description, model (claude-opus-4-6|claude-sonnet-4-6|claude-haiku-4-5-20251001), systemPrompt, maxTokens.

AgentEdge fields: from (agent id, required), to (agent id, required), condition (always|qa_failed|qa_passed|on_error|on_success|manual), label, description.`;

const AGENT_TOOLS = [
  {
    name: 'edit_workflow',
    description:
      'Apply targeted patch operations to the agent workflow. Preferred for adding, modifying, or removing individual agents and edges.\n\nPath syntax:\n- Add agent: op="add", path="agents", value={id, name, role, ...}\n- Edit agent field: op="set", path="agents[id=agent.foo].name", value="New Name"\n- Remove agent: op="remove", path="agents[id=agent.foo]"\n- Add edge: op="add", path="edges", value={from, to, condition, label}\n- Edit edge: op="set", path="edges[from=agent.a,to=agent.b].condition", value="qa_failed"\n- Remove edge: op="remove", path="edges[from=agent.a,to=agent.b]"',
    input_schema: {
      type: 'object',
      required: ['operations', 'summary'],
      properties: {
        summary: { type: 'string', description: 'Human-readable summary of what changed' },
        operations: {
          type: 'array',
          description: 'List of patch operations to apply in order',
          items: {
            type: 'object',
            required: ['op', 'path'],
            properties: {
              op: { type: 'string', enum: ['set', 'add', 'remove'], description: 'Operation type' },
              path: { type: 'string', description: 'Dot-path with optional [key=value] array selectors' },
              value: { description: 'Value to set or add (required for set/add, omit for remove)' },
            },
          },
        },
      },
    },
  },
  {
    name: 'update_workflow',
    description:
      'Replace the FULL workflow YAML. Use as a fallback for large rewrites. For smaller edits, prefer edit_workflow.',
    input_schema: {
      type: 'object',
      required: ['yaml', 'summary'],
      properties: {
        summary: { type: 'string', description: 'Human-readable summary of what changed' },
        yaml: { type: 'string', description: 'Complete AgentWorkflow YAML (must include version, id, name, agents, edges)' },
      },
    },
  },
];

export const useAgentChatStore = create<AgentChatState>((set, get) => ({
  messages: [],
  isStreaming: false,
  currentStreamText: '',
  currentRequestId: null,
  currentToolUses: [],
  panelOpen: false,

  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
  closePanel: () => set({ panelOpen: false }),
  clearMessages: () => set({ messages: [], currentStreamText: '', currentRequestId: null, currentToolUses: [] }),

  cancelStream: () => {
    const { currentRequestId } = get();
    if (currentRequestId && window.electronAPI?.ai) {
      window.electronAPI.ai.cancel(currentRequestId);
    }
    set({ isStreaming: false, currentRequestId: null, currentToolUses: [] });
  },

  sendMessage: async (text: string, workflow: AgentWorkflow) => {
    const api = window.electronAPI?.ai;
    if (!api) return;

    const userMsg: AgentChatMessage = {
      id: `amsg-${Date.now()}-${agentReqCounter++}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    set((s) => ({
      messages: [...s.messages, userMsg],
      isStreaming: true,
      currentStreamText: '',
      currentToolUses: [],
    }));

    const provider = (useSettingsStore.getState().getSetting('aiProvider') as string) || 'anthropic';
    const apiKey = provider === 'google'
      ? (useSettingsStore.getState().getSetting('googleApiKey') as string) || undefined
      : (useSettingsStore.getState().getSetting('anthropicApiKey') as string) || undefined;
    const aiModel = (useSettingsStore.getState().getSetting('aiModel') as string) || undefined;
    const maxTokens = (useSettingsStore.getState().getSetting('aiMaxTokens') as number) || 32768;

    const workflowYaml = yaml.dump(workflow, { indent: 2, lineWidth: 120, noRefs: true, sortKeys: false });
    const systemPrompt = `${AGENTS_SYSTEM_PROMPT}\n\nCurrent workflow YAML:\n\`\`\`yaml\n${workflowYaml}\n\`\`\``;

    const apiMessages = get().messages.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    const requestId = `areq-${Date.now()}-${agentReqCounter++}`;
    set({ currentRequestId: requestId });

    const cleanups: Array<() => void> = [];

    cleanups.push(
      api.onChunk(requestId, (chunk) => {
        set((s) => ({ currentStreamText: s.currentStreamText + chunk }));
      })
    );

    cleanups.push(
      api.onToolUse(requestId, (tool) => {
        const input = tool.input as Record<string, unknown>;
        const summary = (input.summary as string) || tool.name;

        console.group(`[Agent AI] Tool use: ${tool.name}`);
        console.log('[Agent AI] Summary:', summary);
        console.log('[Agent AI] Full input:', JSON.parse(JSON.stringify(input)));

        let status: AgentToolUse['status'] = 'applied';
        let errors: string[] | undefined;

        const currentWorkflow = useAgentsStore.getState().workflows.find(
          (w) => w.id === workflow.id
        );

        if (!currentWorkflow) {
          status = 'error';
          errors = [`Workflow "${workflow.id}" not found in store`];
          console.warn('[Agent AI] Workflow not found in store');
        } else if (tool.name === 'edit_workflow') {
          const operations = input.operations as EditOperation[];
          console.log('[Agent AI] Operations:', operations);

          const currentYaml = yaml.dump(currentWorkflow, {
            indent: 2, lineWidth: 120, noRefs: true, sortKeys: false,
          });
          const result = applyOperations(currentYaml, operations);
          console.log('[Agent AI] Apply result:', { applied: result.applied, errors: result.errors });

          if (result.applied > 0) {
            try {
              const updated = yaml.load(result.yaml) as AgentWorkflow;
              if (updated && updated.id) {
                if (!Array.isArray(updated.agents)) updated.agents = [];
                if (!Array.isArray(updated.edges)) updated.edges = [];
                useAgentsStore.getState().updateWorkflow(updated);
                console.log('[Agent AI] Workflow updated successfully');
                if (result.errors.length > 0) errors = result.errors;
              } else {
                status = 'error';
                errors = ['Parsed YAML missing id field'];
                console.warn('[Agent AI] Parsed YAML missing id:', updated);
              }
            } catch (e) {
              status = 'error';
              errors = [`YAML parse error: ${(e as Error).message}`];
              console.warn('[Agent AI] YAML parse error:', e);
            }
          } else {
            status = 'error';
            errors = result.errors.length > 0 ? result.errors : ['No operations were applied'];
            console.warn('[Agent AI] No operations applied. Errors:', result.errors);
          }
        } else if (tool.name === 'update_workflow') {
          const rawYaml = input.yaml as string;
          console.log('[Agent AI] Full YAML replacement, length:', rawYaml?.length);

          if (!rawYaml) {
            status = 'error';
            errors = ['No YAML content in tool response'];
          } else {
            try {
              const updated = yaml.load(rawYaml) as AgentWorkflow;
              if (updated && updated.id) {
                if (!Array.isArray(updated.agents)) updated.agents = [];
                if (!Array.isArray(updated.edges)) updated.edges = [];
                useAgentsStore.getState().updateWorkflow(updated);
                console.log('[Agent AI] Full workflow replacement applied');
              } else {
                status = 'error';
                errors = ['Parsed YAML missing id or name'];
                console.warn('[Agent AI] update_workflow: missing id/name in parsed YAML');
              }
            } catch (e) {
              status = 'error';
              errors = [`YAML parse error: ${(e as Error).message}`];
              console.warn('[Agent AI] update_workflow parse error:', e);
            }
          }
        } else {
          status = 'error';
          errors = [`Unknown tool: ${tool.name}`];
        }

        console.log('[Agent AI] Final status:', status, errors || '(no errors)');
        console.groupEnd();

        const toolUse: AgentToolUse = { id: tool.id, name: tool.name, summary, status, errors };
        set((s) => ({ currentToolUses: [...s.currentToolUses, toolUse] }));
      })
    );

    cleanups.push(
      api.onDone(requestId, () => {
        const { currentStreamText, currentToolUses } = get();
        const assistantMsg: AgentChatMessage = {
          id: `amsg-${Date.now()}-${agentReqCounter++}`,
          role: 'assistant',
          content: currentStreamText,
          toolUses: currentToolUses.length > 0 ? [...currentToolUses] : undefined,
          timestamp: Date.now(),
        };
        set((s) => ({
          messages: [...s.messages, assistantMsg],
          isStreaming: false,
          currentStreamText: '',
          currentToolUses: [],
          currentRequestId: null,
        }));
        cleanups.forEach((fn) => fn());
      })
    );

    cleanups.push(
      api.onError(requestId, (error) => {
        const errorMsg: AgentChatMessage = {
          id: `amsg-${Date.now()}-${agentReqCounter++}`,
          role: 'assistant',
          content: `*Error: ${error}*`,
          timestamp: Date.now(),
        };
        set((s) => ({
          messages: [...s.messages, errorMsg],
          isStreaming: false,
          currentStreamText: '',
          currentToolUses: [],
          currentRequestId: null,
        }));
        cleanups.forEach((fn) => fn());
      })
    );

    api.chat({
      messages: apiMessages,
      systemPrompt,
      tools: AGENT_TOOLS,
      requestId,
      apiKey,
      model: aiModel,
      maxTokens,
      provider: provider as 'anthropic' | 'google',
    });
  },
}));

// ─── AgentChatPanel UI ───────────────────────────────────────────────────────

interface AgentChatPanelProps {
  workflowId: string;
}

export function AgentChatPanel({ workflowId }: AgentChatPanelProps) {
  const messages = useAgentChatStore((s) => s.messages);
  const isStreaming = useAgentChatStore((s) => s.isStreaming);
  const currentStreamText = useAgentChatStore((s) => s.currentStreamText);
  const currentToolUses = useAgentChatStore((s) => s.currentToolUses);
  const panelOpen = useAgentChatStore((s) => s.panelOpen);
  const closePanel = useAgentChatStore((s) => s.closePanel);
  const clearMessages = useAgentChatStore((s) => s.clearMessages);
  const cancelStream = useAgentChatStore((s) => s.cancelStream);

  const workflows = useAgentsStore((s) => s.workflows);
  const workflow = workflows.find((w) => w.id === workflowId);

  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentStreamText]);

  useEffect(() => {
    if (panelOpen) textareaRef.current?.focus();
  }, [panelOpen]);

  const handleSend = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming || !workflow) return;
    setInput('');
    useAgentChatStore.getState().sendMessage(trimmed, workflow);
  }, [input, isStreaming, workflow]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  if (!panelOpen) return null;

  return (
    <div className="absolute top-0 right-0 bottom-0 w-[400px] z-20 bg-gray-900 border-l border-gray-700 flex flex-col shadow-2xl">
      <div className="h-12 border-b border-gray-700 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-400" />
          <span className="text-sm font-semibold text-gray-200">AI Workflow Designer</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={clearMessages}
            className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
            title="Clear chat"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={closePanel}
            className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3" style={{ minHeight: 0 }}>
        {messages.length === 0 && !isStreaming && (
          <div className="text-center text-gray-500 text-sm mt-8">
            <p>Describe the agent workflow you want to build.</p>
            <p className="mt-2 text-xs text-gray-600">
              e.g. "Add a QA agent that reviews the builder's output and loops back on failure"
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`mb-4 ${msg.role === 'user' ? 'flex justify-end' : ''}`}>
            {msg.role === 'user' ? (
              <div className="bg-blue-600/20 border border-blue-600/30 rounded-lg px-3 py-2 max-w-[85%]">
                <p className="text-sm text-gray-200 whitespace-pre-wrap">{msg.content}</p>
              </div>
            ) : (
              <div className="max-w-[95%] space-y-2">
                {msg.toolUses && msg.toolUses.length > 0 && (
                  <div className="space-y-1">
                    {msg.toolUses.map((t) => (
                      <div
                        key={t.id}
                        className={`flex items-start gap-2 text-xs px-2 py-1.5 rounded ${
                          t.status === 'applied'
                            ? 'bg-green-900/20 text-green-400'
                            : 'bg-red-900/20 text-red-400'
                        }`}
                      >
                        {t.status === 'applied' ? (
                          <Check className="w-3 h-3 mt-0.5 shrink-0" />
                        ) : (
                          <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                        )}
                        <div>
                          <span>{t.summary}</span>
                          {t.errors && t.errors.length > 0 && (
                            <ul className="mt-0.5 space-y-0.5">
                              {t.errors.map((e, i) => (
                                <li key={i} className="opacity-80">{e}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {msg.content && (
                  <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                )}
              </div>
            )}
          </div>
        ))}

        {isStreaming && (
          <div className="mb-4 space-y-2">
            {currentToolUses.map((t) => (
              <div
                key={t.id}
                className={`flex items-start gap-2 text-xs px-2 py-1.5 rounded ${
                  t.status === 'applied' ? 'bg-green-900/20 text-green-400' : 'bg-red-900/20 text-red-400'
                }`}
              >
                {t.status === 'applied' ? (
                  <Check className="w-3 h-3 mt-0.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                )}
                <span>{t.summary}</span>
              </div>
            ))}
            {currentStreamText ? (
              <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">{currentStreamText}</p>
            ) : (
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            )}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-gray-700 p-3 shrink-0">
        <div className="flex gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isStreaming ? 'Waiting...' : 'Describe a change to this workflow...'}
            disabled={isStreaming}
            rows={2}
            className="flex-1 bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 resize-none border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-500 disabled:opacity-50"
          />
          {isStreaming ? (
            <button
              onClick={cancelStream}
              className="self-end p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              title="Stop"
            >
              <Square className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!input.trim() || !workflow}
              className="self-end p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              title="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
