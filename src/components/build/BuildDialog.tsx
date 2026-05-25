import { useState, useEffect, useRef, useCallback } from 'react';
import { Dialog } from '../crud/Dialog';
import { useDocumentStore, useSchemaStore, useProjectStore, useSettingsStore } from '../../stores';
import { generateBuildSystemPrompt, generateBuildUserMessage } from '../../lib/prompt/generateBuildPrompt';
import { isNodeImplementable } from '../../lib/schema/implementable';
import { ARCHIGRAPH_SKILL_FILENAME, getArchigraphSkillContent } from '../../lib/workspace/archigraphSkill';
import { CheckCircle, Loader2, AlertCircle, Clock, FileText, RefreshCw } from 'lucide-react';
import type { Node } from '../../types/archigraph';

type NodeBuildStatus = 'pending' | 'generating' | 'done' | 'error' | 'truncated';

interface NodeBuildState {
  node: Node;
  status: NodeBuildStatus;
  error?: string;
  streamText?: string;
  workspaceDir: string;
  claudeMdExists: boolean;
}

interface BuildDialogProps {
  onClose: () => void;
}

/**
 * Sync a single node: create dir, call AI, write AGENTS.md.
 * Updates state via the provided setter keyed by node ID.
 */
async function syncNode(
  entry: NodeBuildState,
  document: NonNullable<ReturnType<typeof useDocumentStore.getState>['document']>,
  schema: ReturnType<typeof useSchemaStore.getState>['schema'],
  apiKey: string | undefined,
  systemPrompt: string,
  setNodes: React.Dispatch<React.SetStateAction<NodeBuildState[]>>,
  abortRef: React.RefObject<Set<string>>,
  activeRequestsRef: React.RefObject<Map<string, string>>,
  provider?: 'anthropic' | 'google',
  thinking?: boolean,
  thinkingBudget?: number,
): Promise<void> {
  const api = window.electronAPI;
  if (!api) return;

  const nodeId = entry.node.id;

  const updateNode = (patch: Partial<NodeBuildState>) =>
    setNodes((prev) => prev.map((n) => (n.node.id === nodeId ? { ...n, ...patch } : n)));

  updateNode({ status: 'generating', streamText: '', error: undefined });

  try {
    await api.fs.mkdir(entry.workspaceDir);

    // Write the standard skill file (always overwritten to stay current)
    await api.fs.writeFile(
      `${entry.workspaceDir}/${ARCHIGRAPH_SKILL_FILENAME}`,
      getArchigraphSkillContent(),
    );

    const userMessage = generateBuildUserMessage(entry.node, document, schema);
    const requestId = `build-${nodeId}-${Date.now()}`;
    activeRequestsRef.current.set(nodeId, requestId);

    const { text: result, stopReason } = await new Promise<{ text: string; stopReason: string }>((resolve, reject) => {
      let accumulated = '';

      const cleanupChunk = api.ai.onChunk(requestId, (text) => {
        accumulated += text;
        updateNode({ streamText: accumulated });
      });

      const cleanupDone = api.ai.onDone(requestId, (doneResult) => {
        cleanupChunk();
        cleanupDone();
        cleanupError();
        resolve({ text: accumulated, stopReason: doneResult.stopReason });
      });

      const cleanupError = api.ai.onError(requestId, (error) => {
        cleanupChunk();
        cleanupDone();
        cleanupError();
        reject(new Error(error));
      });

      api.ai.chat({
        messages: [{ role: 'user', content: userMessage }],
        systemPrompt,
        tools: [],
        requestId,
        apiKey,
        maxTokens: 32768,
        provider,
        thinking: thinking || undefined,
        thinkingBudget: thinking ? thinkingBudget : undefined,
      }).catch((err) => {
        cleanupChunk();
        cleanupDone();
        cleanupError();
        reject(err);
      });
    });

    if (abortRef.current.has(nodeId)) return;

    const wasTruncated = stopReason === 'max_tokens';
    const fileContent = wasTruncated
      ? result + '\n\n---\n\n> **Warning**: This file was truncated because the AI model reached its output token limit. Re-generate with a simpler architecture or split this node into smaller components.\n'
      : result;

    await api.fs.writeFile(`${entry.workspaceDir}/AGENTS.md`, fileContent);

    if (wasTruncated) {
      updateNode({ status: 'truncated', claudeMdExists: true, streamText: fileContent, error: 'Output was truncated — the model hit the token limit. The AGENTS.md file is incomplete.' });
    } else {
      updateNode({ status: 'done', claudeMdExists: true, streamText: result });
    }
  } catch (err) {
    if (abortRef.current.has(nodeId)) return;
    updateNode({ status: 'error', error: err instanceof Error ? err.message : String(err) });
  } finally {
    activeRequestsRef.current.delete(nodeId);
  }
}

export function BuildDialog({ onClose }: BuildDialogProps) {
  const document = useDocumentStore((s) => s.document);
  const schema = useSchemaStore((s) => s.schema);
  const projectDir = useProjectStore((s) => s.projectDir);

  const [nodes, setNodes] = useState<NodeBuildState[]>([]);
  const abortRef = useRef(new Set<string>());
  const activeRequestsRef = useRef(new Map<string, string>());

  // Find implementable nodes on mount
  useEffect(() => {
    if (!document || !projectDir) return;

    const implementable: NodeBuildState[] = [];
    for (const node of document.nodes) {
      if (!isNodeImplementable(node, schema)) continue;

      const workspaceDir = `${projectDir}/implementations/${node.id}`;
      implementable.push({
        node,
        status: 'pending',
        workspaceDir,
        claudeMdExists: false,
      });
    }

    setNodes(implementable);

    // Check which already have AGENTS.md
    const checkExistence = async () => {
      const api = window.electronAPI;
      if (!api) return;

      const updated = await Promise.all(
        implementable.map(async (entry) => {
          const exists = await api.fs.exists(`${entry.workspaceDir}/AGENTS.md`);
          return { ...entry, claudeMdExists: exists };
        })
      );
      setNodes(updated);
    };
    checkExistence();
  }, [document, schema, projectDir]);

  // Sync a single node
  const handleSyncOne = useCallback(
    async (nodeId: string) => {
      if (!document) return;

      const entry = nodes.find((n) => n.node.id === nodeId);
      if (!entry || entry.status === 'generating') return;

      abortRef.current.delete(nodeId);
      const systemPrompt = generateBuildSystemPrompt();
      const provider = (useSettingsStore.getState().getSetting('aiProvider') as string) || 'anthropic';
      const apiKey = provider === 'google'
        ? (useSettingsStore.getState().getSetting('googleApiKey') as string) || undefined
        : (useSettingsStore.getState().getSetting('anthropicApiKey') as string) || undefined;
      const thinking = !!useSettingsStore.getState().getSetting('aiThinking');
      const thinkingBudget = (useSettingsStore.getState().getSetting('aiThinkingBudget') as number) || 10000;
      await syncNode(entry, document, schema, apiKey, systemPrompt, setNodes, abortRef, activeRequestsRef, provider as 'anthropic' | 'google', thinking, thinkingBudget);
    },
    [nodes, document, schema],
  );

  // Sync all nodes in parallel
  const handleSyncAll = useCallback(async () => {
    if (!document) return;

    abortRef.current.clear();
    const systemPrompt = generateBuildSystemPrompt();
    const provider = (useSettingsStore.getState().getSetting('aiProvider') as string) || 'anthropic';
    const apiKey = provider === 'google'
      ? (useSettingsStore.getState().getSetting('googleApiKey') as string) || undefined
      : (useSettingsStore.getState().getSetting('anthropicApiKey') as string) || undefined;
    const thinking = !!useSettingsStore.getState().getSetting('aiThinking');
    const thinkingBudget = (useSettingsStore.getState().getSetting('aiThinkingBudget') as number) || 10000;

    await Promise.allSettled(
      nodes.map((entry) =>
        syncNode(entry, document, schema, apiKey, systemPrompt, setNodes, abortRef, activeRequestsRef, provider as 'anthropic' | 'google', thinking, thinkingBudget),
      ),
    );
  }, [nodes, document, schema]);

  // Cancel a single node
  const handleCancelOne = useCallback((nodeId: string) => {
    abortRef.current.add(nodeId);
    const requestId = activeRequestsRef.current.get(nodeId);
    if (requestId) {
      window.electronAPI?.ai.cancel(requestId);
    }
    setNodes((prev) =>
      prev.map((n) => (n.node.id === nodeId && n.status === 'generating' ? { ...n, status: 'pending' } : n)),
    );
  }, []);

  // Cancel all
  const handleCancelAll = useCallback(() => {
    for (const [nodeId, requestId] of activeRequestsRef.current) {
      abortRef.current.add(nodeId);
      window.electronAPI?.ai.cancel(requestId);
    }
    setNodes((prev) => prev.map((n) => (n.status === 'generating' ? { ...n, status: 'pending' } : n)));
  }, []);

  const generatingCount = nodes.filter((n) => n.status === 'generating').length;
  const completedCount = nodes.filter((n) => n.status === 'done').length;
  const truncatedCount = nodes.filter((n) => n.status === 'truncated').length;
  const errorCount = nodes.filter((n) => n.status === 'error').length;
  const isSyncing = generatingCount > 0;

  const footer = (
    <div className="flex items-center justify-between">
      <div className="text-sm text-gray-400">
        {nodes.length === 0
          ? 'No implementable nodes found'
          : isSyncing
            ? `Generating ${generatingCount} of ${nodes.length}...`
            : completedCount > 0 || truncatedCount > 0 || errorCount > 0
              ? `${completedCount} done${truncatedCount > 0 ? `, ${truncatedCount} truncated` : ''}${errorCount > 0 ? `, ${errorCount} error(s)` : ''}`
              : `${nodes.length} node(s) ready`}
      </div>
      <div className="flex gap-2">
        <button
          onClick={onClose}
          className="px-3 py-1.5 text-sm text-gray-300 hover:text-white bg-gray-800 hover:bg-gray-700 rounded transition-colors"
        >
          Close
        </button>
        {isSyncing ? (
          <button
            onClick={handleCancelAll}
            className="px-3 py-1.5 text-sm text-white bg-red-600 hover:bg-red-700 rounded transition-colors"
          >
            Cancel All
          </button>
        ) : (
          <button
            onClick={handleSyncAll}
            disabled={nodes.length === 0}
            className="px-3 py-1.5 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Sync All
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Dialog title="Build Workspaces" onClose={onClose} footer={footer} maxWidth="lg">
      {nodes.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <p>No implementable nodes found.</p>
          <p className="text-sm mt-2">
            Mark node kinds as <code className="text-gray-300">implementable: true</code> in the Schema Editor,
            or set <code className="text-gray-300">implementable: true</code> on individual nodes.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {nodes.map((entry) => (
            <div
              key={entry.node.id}
              className={`rounded border p-3 ${
                entry.status === 'generating'
                  ? 'border-blue-600 bg-blue-950/30'
                  : entry.status === 'done'
                    ? 'border-green-800 bg-green-950/20'
                    : entry.status === 'truncated'
                      ? 'border-amber-800 bg-amber-950/20'
                      : entry.status === 'error'
                        ? 'border-red-800 bg-red-950/20'
                        : 'border-gray-800 bg-gray-900/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <StatusIcon status={entry.status} />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-gray-200 truncate">
                      {entry.node.name || entry.node.id}
                    </div>
                    <div className="text-xs text-gray-500 truncate">
                      {entry.node.kind} · {entry.node.id}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {entry.claudeMdExists && entry.status !== 'generating' && (
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <FileText className="w-3 h-3" /> exists
                    </span>
                  )}
                  {entry.status === 'generating' ? (
                    <button
                      onClick={() => handleCancelOne(entry.node.id)}
                      className="px-2 py-1 text-xs text-red-400 hover:text-red-300 hover:bg-red-950/50 rounded transition-colors"
                      title="Cancel"
                    >
                      Cancel
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSyncOne(entry.node.id)}
                      className="p-1 text-gray-400 hover:text-blue-400 hover:bg-gray-800 rounded transition-colors"
                      title="Sync this node"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Streaming preview */}
              {entry.status === 'generating' && entry.streamText && (
                <div className="mt-2 max-h-32 overflow-y-auto">
                  <pre className="text-xs text-gray-400 whitespace-pre-wrap font-mono leading-relaxed">
                    {entry.streamText.slice(-500)}
                  </pre>
                </div>
              )}

              {/* Truncation warning */}
              {entry.status === 'truncated' && entry.error && (
                <div className="mt-2 text-xs text-amber-400">{entry.error}</div>
              )}

              {/* Error message */}
              {entry.status === 'error' && entry.error && (
                <div className="mt-2 text-xs text-red-400">{entry.error}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </Dialog>
  );
}

function StatusIcon({ status }: { status: NodeBuildStatus }) {
  switch (status) {
    case 'pending':
      return <Clock className="w-4 h-4 text-gray-500 shrink-0" />;
    case 'generating':
      return <Loader2 className="w-4 h-4 text-blue-400 animate-spin shrink-0" />;
    case 'done':
      return <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />;
    case 'truncated':
      return <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />;
    case 'error':
      return <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />;
  }
}
