import { create } from 'zustand';
import { useDocumentStore } from './documentStore';
import { useSchemaStore } from './schemaStore';
import { useSelectionStore } from './selectionStore';
import { useSettingsStore } from './settingsStore';
import { createEditorPrompt } from '../lib/ai/editorPromptCreator';
import { aiTools, schemaTools } from '../lib/ai/tools';
import { validateArchigraphYaml, validateSchemaYaml } from '../lib/ai/validator';
import { applyOperations, type EditOperation } from '../lib/ai/operations';

export interface ChatToolUse {
  id: string;
  name: string;
  input: Record<string, unknown>;
  summary: string;
  status: 'pending' | 'applied' | 'accepted' | 'undone' | 'error';
  errors?: string[];
  previousYaml?: string;
  appliedYaml?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolUses?: ChatToolUse[];
  timestamp: number;
}

export type StreamingPhase = 'connecting' | 'thinking' | 'generating' | 'applying';
export type EditorContext = 'archigraph' | 'schema';

interface ChatState {
  messages: ChatMessage[];
  isStreaming: boolean;
  panelOpen: boolean;
  editorContext: EditorContext;
  currentStreamText: string;
  currentRequestId: string | null;
  currentToolUses: ChatToolUse[];
  streamStartTime: number | null;
  streamingPhase: StreamingPhase | null;

  togglePanel: () => void;
  openPanel: () => void;
  closePanel: () => void;
  setEditorContext: (context: EditorContext) => void;
  sendMessage: (text: string) => Promise<void>;
  cancelStream: () => void;
  acceptToolUse: (messageId: string, toolUseId: string) => void;
  undoToolUse: (messageId: string, toolUseId: string) => void;
  reapplyToolUse: (messageId: string, toolUseId: string) => void;
  clearMessages: () => void;
}

let requestCounter = 0;

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isStreaming: false,
  panelOpen: false,
  editorContext: 'archigraph' as EditorContext,
  currentStreamText: '',
  currentRequestId: null,
  currentToolUses: [],
  streamStartTime: null,
  streamingPhase: null,

  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
  openPanel: () => set({ panelOpen: true }),
  closePanel: () => set({ panelOpen: false }),

  setEditorContext: (context: EditorContext) => {
    const current = get().editorContext;
    if (current !== context) {
      set({
        editorContext: context,
        messages: [],
        currentStreamText: '',
        currentToolUses: [],
        currentRequestId: null,
        streamStartTime: null,
        streamingPhase: null,
      });
    }
  },

  clearMessages: () => set({ messages: [], currentStreamText: '', currentToolUses: [], currentRequestId: null, streamStartTime: null, streamingPhase: null }),

  cancelStream: () => {
    const { currentRequestId } = get();
    if (currentRequestId && window.electronAPI?.ai) {
      window.electronAPI.ai.cancel(currentRequestId);
    }
    set({ isStreaming: false, currentRequestId: null, streamStartTime: null, streamingPhase: null });
  },

  sendMessage: async (text: string) => {
    const api = window.electronAPI?.ai;
    if (!api) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}-${requestCounter++}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    set((s) => ({
      messages: [...s.messages, userMessage],
      isStreaming: true,
      currentStreamText: '',
      currentToolUses: [],
      streamStartTime: Date.now(),
      streamingPhase: 'connecting' as StreamingPhase,
    }));

    // Build context
    const docStore = useDocumentStore.getState();
    const schemaStore = useSchemaStore.getState();
    const selectedNodeId = useSelectionStore.getState().selectedNodeId;
    const customSystemPrompt = (useSettingsStore.getState().getSetting('chatSystemPrompt') as string) || '';
    const provider = (useSettingsStore.getState().getSetting('aiProvider') as string) || 'anthropic';
    const apiKey = provider === 'google'
      ? (useSettingsStore.getState().getSetting('googleApiKey') as string) || undefined
      : (useSettingsStore.getState().getSetting('anthropicApiKey') as string) || undefined;
    const aiModel = (useSettingsStore.getState().getSetting('aiModel') as string) || '';
    const maxTokens = (useSettingsStore.getState().getSetting('aiMaxTokens') as number) || 32768;
    const thinking = !!useSettingsStore.getState().getSetting('aiThinking');
    const thinkingBudget = (useSettingsStore.getState().getSetting('aiThinkingBudget') as number) || 10000;

    const archigraphYaml = docStore.rawYaml || docStore.getYaml();
    const schemaYaml = schemaStore.rawYaml;

    const editorContext = get().editorContext;

    const systemPrompt = createEditorPrompt({
      archigraphYaml,
      schemaYaml,
      schema: schemaStore.schema,
      document: docStore.document,
      selectedNodeId,
      customSystemPrompt,
      editorContext,
    });

    // Build message history for API (text-only for simplicity)
    const apiMessages = get().messages.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    console.group(`[AI Chat] Request`);
    console.log('[AI Chat] System prompt:', systemPrompt);
    console.log('[AI Chat] Messages:', apiMessages);
    console.log('[AI Chat] Tools:', aiTools);
    console.groupEnd();

    const requestId = `req-${Date.now()}-${requestCounter++}`;
    set({ currentRequestId: requestId });

    // Set up listeners
    const cleanups: Array<() => void> = [];

    cleanups.push(
      api.onStatus(requestId, (status) => {
        if (status === 'thinking') {
          set({ streamingPhase: 'thinking' as StreamingPhase });
        }
      }),
    );

    cleanups.push(
      api.onChunk(requestId, (text) => {
        set((s) => ({
          currentStreamText: s.currentStreamText + text,
          streamingPhase: s.streamingPhase === 'connecting' || s.streamingPhase === 'thinking'
            ? 'generating' as StreamingPhase
            : s.streamingPhase,
        }));
      }),
    );

    cleanups.push(
      api.onToolUse(requestId, (tool) => {
        set({ streamingPhase: 'applying' as StreamingPhase });

        const input = tool.input as Record<string, unknown>;
        const summary = (input.summary as string) || tool.name;

        console.group(`[AI Chat] Tool use: ${tool.name}`);
        console.log('[AI Chat] Summary:', summary);
        console.log('[AI Chat] Full input:', JSON.parse(JSON.stringify(input)));

        let status: ChatToolUse['status'] = 'applied';
        let errors: string[] | undefined;
        let previousYaml: string | undefined;
        let appliedYaml: string | undefined;

        if (tool.name === 'edit_archigraph') {
          // setIn operations on the archigraph document
          const operations = input.operations as EditOperation[];
          console.log('[AI Chat] Operations:', operations);

          const currentYaml = useDocumentStore.getState().rawYaml || useDocumentStore.getState().getYaml();
          const result = applyOperations(currentYaml, operations);
          console.log('[AI Chat] Apply result:', { applied: result.applied, errors: result.errors });

          if (result.applied > 0) {
            const validation = validateArchigraphYaml(result.yaml);
            if (validation.warnings.length > 0) {
              console.warn('[AI Chat] Validation warnings (non-blocking):', validation.warnings);
            }
            if (validation.valid) {
              previousYaml = currentYaml;
              appliedYaml = result.yaml;
              useDocumentStore.getState().updateYaml(result.yaml);
              console.log('[AI Chat] Auto-applied archigraph edits (%d operations)', result.applied);
              console.log('[AI Chat] Previous YAML length:', currentYaml.length, '→ New:', result.yaml.length);
              console.log('[AI Chat] Applied YAML:\n', result.yaml);
            } else {
              status = 'error';
              errors = [...result.errors, ...validation.errors];
              console.warn('[AI Chat] Post-edit validation failed:', validation.errors);
            }
          } else {
            status = 'error';
            errors = result.errors.length > 0 ? result.errors : ['No operations were applied'];
          }
          if (status === 'applied' && result.errors.length > 0) {
            // Partial success — some ops failed
            errors = result.errors;
          }
        } else if (tool.name === 'edit_schema') {
          // setIn operations on the schema
          const operations = input.operations as EditOperation[];
          console.log('[AI Chat] Operations:', operations);

          const currentYaml = useSchemaStore.getState().rawYaml;
          const result = applyOperations(currentYaml, operations);
          console.log('[AI Chat] Apply result:', { applied: result.applied, errors: result.errors });

          if (result.applied > 0) {
            const validation = validateSchemaYaml(result.yaml);
            if (validation.warnings.length > 0) {
              console.warn('[AI Chat] Validation warnings (non-blocking):', validation.warnings);
            }
            if (validation.valid) {
              previousYaml = currentYaml;
              appliedYaml = result.yaml;
              useSchemaStore.getState().loadSchema(result.yaml);
              console.log('[AI Chat] Auto-applied schema edits (%d operations)', result.applied);
              console.log('[AI Chat] Previous YAML length:', currentYaml.length, '→ New:', result.yaml.length);
              console.log('[AI Chat] Applied YAML:\n', result.yaml);
            } else {
              status = 'error';
              errors = [...result.errors, ...validation.errors];
              console.warn('[AI Chat] Post-edit validation failed:', validation.errors);
            }
          } else {
            status = 'error';
            errors = result.errors.length > 0 ? result.errors : ['No operations were applied'];
          }
          if (status === 'applied' && result.errors.length > 0) {
            errors = result.errors;
          }
        } else if (tool.name === 'update_archigraph') {
          // Full YAML replacement (fallback)
          const yaml = input.yaml as string;
          console.log('[AI Chat] Full YAML replacement, length:', yaml?.length);

          if (!yaml) {
            status = 'error';
            errors = ['No YAML content in tool response'];
          } else {
            const validation = validateArchigraphYaml(yaml);
            if (validation.warnings.length > 0) {
              console.warn('[AI Chat] Validation warnings (non-blocking):', validation.warnings);
            }
            if (validation.valid) {
              const yamlToApply = validation.sanitized || yaml;
              previousYaml = useDocumentStore.getState().rawYaml || useDocumentStore.getState().getYaml();
              appliedYaml = yamlToApply;
              useDocumentStore.getState().updateYaml(yamlToApply);
              console.log('[AI Chat] Auto-applied archigraph full replacement');
              if (validation.sanitized) {
                console.log('[AI Chat] YAML was auto-sanitized before applying');
              }
            } else {
              status = 'error';
              errors = validation.errors;
              console.warn('[AI Chat] Archigraph validation failed:', validation.errors);
            }
          }
        } else if (tool.name === 'update_schema') {
          // Full YAML replacement (fallback)
          const yaml = input.yaml as string;
          console.log('[AI Chat] Full YAML replacement, length:', yaml?.length);

          if (!yaml) {
            status = 'error';
            errors = ['No YAML content in tool response'];
          } else {
            const validation = validateSchemaYaml(yaml);
            if (validation.warnings.length > 0) {
              console.warn('[AI Chat] Validation warnings (non-blocking):', validation.warnings);
            }
            if (validation.valid) {
              const yamlToApply = validation.sanitized || yaml;
              previousYaml = useSchemaStore.getState().rawYaml;
              appliedYaml = yamlToApply;
              useSchemaStore.getState().loadSchema(yamlToApply);
              console.log('[AI Chat] Auto-applied schema full replacement');
              if (validation.sanitized) {
                console.log('[AI Chat] YAML was auto-sanitized before applying');
              }
            } else {
              status = 'error';
              errors = validation.errors;
              console.warn('[AI Chat] Schema validation failed:', validation.errors);
            }
          }
        } else {
          status = 'error';
          errors = [`Unknown tool: ${tool.name}`];
        }

        console.log('[AI Chat] Final status:', status, errors || '(no errors)');
        console.groupEnd();

        const toolUse: ChatToolUse = {
          id: tool.id,
          name: tool.name,
          input: tool.input,
          summary,
          status,
          errors,
          previousYaml,
          appliedYaml,
        };
        set((s) => ({
          currentToolUses: [...s.currentToolUses, toolUse],
        }));
      }),
    );

    cleanups.push(
      api.onDone(requestId, () => {
        const state = get();
        console.group('[AI Chat] Response complete');
        console.log('[AI Chat] Assistant text:', state.currentStreamText || '(no text)');
        if (state.currentToolUses.length > 0) {
          console.log(`[AI Chat] ${state.currentToolUses.length} tool use(s):`);
          state.currentToolUses.forEach((t, i) => {
            console.group(`[AI Chat]   [${i}] ${t.name} → ${t.status}: ${t.summary}`);
            if (t.errors?.length) {
              console.warn('[AI Chat]   Errors:', t.errors);
            }
            if (t.appliedYaml) {
              console.log('[AI Chat]   Applied YAML:', t.appliedYaml);
            }
            if (t.name === 'edit_archigraph' || t.name === 'edit_schema') {
              const ops = (t.input as Record<string, unknown>).operations as EditOperation[];
              console.table(ops.map((op) => ({
                op: op.op,
                path: op.path,
                value: op.value !== undefined ? JSON.stringify(op.value).slice(0, 120) : '(none)',
              })));
            }
            console.groupEnd();
          });
        }
        console.groupEnd();

        const assistantMessage: ChatMessage = {
          id: `msg-${Date.now()}-${requestCounter++}`,
          role: 'assistant',
          content: state.currentStreamText,
          toolUses: state.currentToolUses.length > 0 ? [...state.currentToolUses] : undefined,
          timestamp: Date.now(),
        };

        set((s) => ({
          messages: [...s.messages, assistantMessage],
          isStreaming: false,
          currentStreamText: '',
          currentToolUses: [],
          currentRequestId: null,
          streamStartTime: null,
          streamingPhase: null,
        }));

        cleanups.forEach((fn) => fn());
      }),
    );

    cleanups.push(
      api.onError(requestId, (error) => {
        const state = get();
        const elapsed = state.streamStartTime ? Math.round((Date.now() - state.streamStartTime) / 1000) : 0;
        const isTimeout = error.includes('timeout') || error.includes('Timeout') || error.includes('ETIMEDOUT');
        const friendlyError = isTimeout
          ? `Request timed out after ${elapsed}s. The AI may need more time for complex requests. Try simplifying your request or increasing the timeout in Settings.`
          : error;

        // If we accumulated any text, save it as a message
        if (state.currentStreamText) {
          const assistantMessage: ChatMessage = {
            id: `msg-${Date.now()}-${requestCounter++}`,
            role: 'assistant',
            content: state.currentStreamText + `\n\n*Error: ${friendlyError}*`,
            timestamp: Date.now(),
          };
          set((s) => ({
            messages: [...s.messages, assistantMessage],
          }));
        } else {
          const errorMessage: ChatMessage = {
            id: `msg-${Date.now()}-${requestCounter++}`,
            role: 'assistant',
            content: `*Error: ${friendlyError}*`,
            timestamp: Date.now(),
          };
          set((s) => ({
            messages: [...s.messages, errorMessage],
          }));
        }

        set({
          isStreaming: false,
          currentStreamText: '',
          currentToolUses: [],
          currentRequestId: null,
          streamStartTime: null,
          streamingPhase: null,
        });

        cleanups.forEach((fn) => fn());
      }),
    );

    // Start the request
    const tools = editorContext === 'schema' ? schemaTools : aiTools;
    api.chat({
      messages: apiMessages,
      systemPrompt,
      tools,
      requestId,
      apiKey,
      model: aiModel || undefined,
      maxTokens,
      provider: provider as 'anthropic' | 'google',
      thinking: thinking || undefined,
      thinkingBudget: thinking ? thinkingBudget : undefined,
    });
  },

  acceptToolUse: (messageId: string, toolUseId: string) => {
    const { messages } = get();
    const msgIndex = messages.findIndex((m) => m.id === messageId);
    if (msgIndex === -1) return;

    const msg = messages[msgIndex];
    if (!msg.toolUses) return;

    const toolIndex = msg.toolUses.findIndex((t) => t.id === toolUseId);
    if (toolIndex === -1) return;

    const tool = msg.toolUses[toolIndex];
    if (tool.status !== 'applied') return;

    const updatedToolUses = [...msg.toolUses];
    updatedToolUses[toolIndex] = {
      ...tool,
      status: 'accepted',
    };

    const updatedMessages = [...messages];
    updatedMessages[msgIndex] = { ...msg, toolUses: updatedToolUses };
    set({ messages: updatedMessages });
  },

  undoToolUse: (messageId: string, toolUseId: string) => {
    const { messages } = get();
    const msgIndex = messages.findIndex((m) => m.id === messageId);
    if (msgIndex === -1) return;

    const msg = messages[msgIndex];
    if (!msg.toolUses) return;

    const toolIndex = msg.toolUses.findIndex((t) => t.id === toolUseId);
    if (toolIndex === -1) return;

    const tool = msg.toolUses[toolIndex];
    if ((tool.status !== 'applied' && tool.status !== 'accepted') || !tool.previousYaml) return;

    if (tool.name === 'update_archigraph' || tool.name === 'edit_archigraph') {
      useDocumentStore.getState().updateYaml(tool.previousYaml);
    } else if (tool.name === 'update_schema' || tool.name === 'edit_schema') {
      useSchemaStore.getState().loadSchema(tool.previousYaml);
    }

    const updatedToolUses = [...msg.toolUses];
    updatedToolUses[toolIndex] = {
      ...tool,
      status: 'undone',
    };

    const updatedMessages = [...messages];
    updatedMessages[msgIndex] = { ...msg, toolUses: updatedToolUses };
    set({ messages: updatedMessages });
  },

  reapplyToolUse: (messageId: string, toolUseId: string) => {
    const { messages } = get();
    const msgIndex = messages.findIndex((m) => m.id === messageId);
    if (msgIndex === -1) return;

    const msg = messages[msgIndex];
    if (!msg.toolUses) return;

    const toolIndex = msg.toolUses.findIndex((t) => t.id === toolUseId);
    if (toolIndex === -1) return;

    const tool = msg.toolUses[toolIndex];
    if (tool.status !== 'undone' || !tool.appliedYaml) return;

    if (tool.name === 'update_archigraph' || tool.name === 'edit_archigraph') {
      useDocumentStore.getState().updateYaml(tool.appliedYaml);
    } else if (tool.name === 'update_schema' || tool.name === 'edit_schema') {
      useSchemaStore.getState().loadSchema(tool.appliedYaml);
    }

    const updatedToolUses = [...msg.toolUses];
    updatedToolUses[toolIndex] = {
      ...tool,
      status: 'applied',
    };

    const updatedMessages = [...messages];
    updatedMessages[msgIndex] = { ...msg, toolUses: updatedToolUses };
    set({ messages: updatedMessages });
  },
}));
