import { useState, useEffect } from 'react';
import { X, Sparkles, Play, ListVideo } from 'lucide-react';
import { useAgentsStore } from '../../stores/agentsStore';
import { useProjectStore } from '../../stores/projectStore';
import { useRunStore } from '../../stores/runStore';
import { WorkflowList } from './WorkflowList';
import { AgentGraphCanvas } from './AgentGraphCanvas';
import { AgentInspector } from './AgentInspector';
import { AgentChatPanel, useAgentChatStore } from './AgentChatPanel';
import { WorkflowCreateDialog } from './WorkflowCreateDialog';
import { AgentNodeDialog } from './AgentNodeDialog';
import { AgentEdgeDialog } from './AgentEdgeDialog';
import { RunWorkflowDialog } from './RunWorkflowDialog';
import { WorkflowRunPanel } from './WorkflowRunPanel';
import type { AgentNode, AgentEdge } from '../../types/agents';

interface AgentEditorPanelProps {
  onClose: () => void;
}

export function AgentEditorPanel({ onClose }: AgentEditorPanelProps) {
  const workflows = useAgentsStore((s) => s.workflows);
  const selectedWorkflowId = useAgentsStore((s) => s.selectedWorkflowId);
  const selectedAgentId = useAgentsStore((s) => s.selectedAgentId);
  const selectedEdgeIndex = useAgentsStore((s) => s.selectedEdgeIndex);

  const createWorkflow = useAgentsStore((s) => s.createWorkflow);
  const deleteWorkflow = useAgentsStore((s) => s.deleteWorkflow);
  const addAgent = useAgentsStore((s) => s.addAgent);
  const updateAgent = useAgentsStore((s) => s.updateAgent);
  const deleteAgent = useAgentsStore((s) => s.deleteAgent);
  const addEdge = useAgentsStore((s) => s.addEdge);
  const updateEdge = useAgentsStore((s) => s.updateEdge);
  const deleteEdge = useAgentsStore((s) => s.deleteEdge);

  const projectDir = useProjectStore((s) => s.projectDir);
  const saveWorkflow = useAgentsStore((s) => s.saveWorkflow);
  const deleteWorkflowFile = useAgentsStore((s) => s.deleteWorkflowFile);

  const toggleAIPanel = useAgentChatStore((s) => s.togglePanel);
  const aiPanelOpen = useAgentChatStore((s) => s.panelOpen);

  const selectedWorkflow = workflows.find((w) => w.id === selectedWorkflowId) || null;

  // Run store
  const startRun = useRunStore((s) => s.startRun);
  const loadRuns = useRunStore((s) => s.loadRuns);

  // Dialog / panel states
  const [showCreateWorkflow, setShowCreateWorkflow] = useState(false);
  const [showAddAgent, setShowAddAgent] = useState(false);
  const [editAgentId, setEditAgentId] = useState<string | null>(null);
  const [showAddEdge, setShowAddEdge] = useState(false);
  const [editEdgeIndex, setEditEdgeIndex] = useState<number | null>(null);
  const [showRunDialog, setShowRunDialog] = useState(false);
  const [showRunPanel, setShowRunPanel] = useState(false);

  // Load run history when project opens
  useEffect(() => {
    if (projectDir && window.electronAPI) {
      loadRuns(projectDir).catch(() => {});
    }
  }, [projectDir]);

  // ─── Handlers ───────────────────────────────────────────────────────────

  const handleCreateWorkflow = (name: string, description?: string) => {
    const workflow = createWorkflow(name, description);
    setShowCreateWorkflow(false);

    if (projectDir && window.electronAPI) {
      saveWorkflow(projectDir, workflow).catch(() => {});
    }
  };

  const handleDeleteWorkflow = async (id: string) => {
    deleteWorkflow(id);
    if (projectDir && window.electronAPI) {
      await deleteWorkflowFile(projectDir, id).catch(() => {});
    }
  };

  const handleAddAgent = (agent: AgentNode) => {
    if (!selectedWorkflowId) return;
    addAgent(selectedWorkflowId, agent);
    setShowAddAgent(false);
    persistCurrentWorkflow();
  };

  const handleUpdateAgent = (agent: AgentNode) => {
    if (!selectedWorkflowId) return;
    updateAgent(selectedWorkflowId, agent);
    setEditAgentId(null);
    persistCurrentWorkflow();
  };

  const handleDeleteAgent = (agentId: string) => {
    if (!selectedWorkflowId) return;
    deleteAgent(selectedWorkflowId, agentId);
    persistCurrentWorkflow();
  };

  const handleAddEdge = (edge: AgentEdge) => {
    if (!selectedWorkflowId) return;
    addEdge(selectedWorkflowId, edge);
    setShowAddEdge(false);
    persistCurrentWorkflow();
  };

  const handleUpdateEdge = (index: number, edge: AgentEdge) => {
    if (!selectedWorkflowId) return;
    updateEdge(selectedWorkflowId, index, edge);
    setEditEdgeIndex(null);
    persistCurrentWorkflow();
  };

  const handleDeleteEdge = (index: number) => {
    if (!selectedWorkflowId) return;
    deleteEdge(selectedWorkflowId, index);
    persistCurrentWorkflow();
  };

  const persistCurrentWorkflow = () => {
    // Small delay to let Zustand state update first
    setTimeout(() => {
      const workflow = useAgentsStore.getState().workflows.find(
        (w) => w.id === useAgentsStore.getState().selectedWorkflowId
      );
      if (!workflow) return;

      if (projectDir && window.electronAPI) {
        saveWorkflow(projectDir, workflow).catch(() => {});
      }
    }, 50);
  };

  const handleStartRun = async (initialInput: string) => {
    if (!selectedWorkflow || !projectDir) return;
    setShowRunDialog(false);
    setShowRunPanel(true);
    await startRun(selectedWorkflow, initialInput, projectDir);
  };

  // ─── Derived state ───────────────────────────────────────────────────────

  const editingAgent = editAgentId
    ? selectedWorkflow?.agents.find((a) => a.id === editAgentId)
    : null;

  const editingEdge =
    editEdgeIndex !== null ? selectedWorkflow?.edges[editEdgeIndex] : null;

  // ─── Render ─────────────────────────────────────────────────────────────

  return (
    <div className="fixed inset-0 z-50 bg-gray-950 flex flex-col">
      {/* Header */}
      <div className="h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
            title="Back to ArchiGraph"
          >
            <X className="w-5 h-5" />
          </button>
          <span className="text-gray-300 font-medium">Agent Workflows</span>
          {selectedWorkflow && (
            <>
              <span className="text-gray-600">/</span>
              <span className="text-gray-400 text-sm">{selectedWorkflow.name}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedWorkflow && window.electronAPI?.ai && (
            <button
              onClick={toggleAIPanel}
              className={`p-2 rounded transition-colors flex items-center gap-1.5 text-sm ${
                aiPanelOpen
                  ? 'bg-blue-600/20 text-blue-400 hover:bg-blue-600/30'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
              }`}
              title="AI Workflow Designer"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">AI</span>
            </button>
          )}

          {selectedWorkflow && window.electronAPI && (
            <>
              <button
                onClick={() => setShowRunDialog(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-green-700 hover:bg-green-600 text-white rounded transition-colors"
                title="Run this workflow"
              >
                <Play className="w-3.5 h-3.5" />
                Run
              </button>
              <button
                onClick={() => setShowRunPanel((v) => !v)}
                className={`p-2 rounded transition-colors ${
                  showRunPanel
                    ? 'bg-gray-700 text-gray-200'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
                }`}
                title="Toggle run history"
              >
                <ListVideo className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 flex overflow-hidden" style={{ minHeight: 0 }}>
        {/* Left: Workflow list */}
        <WorkflowList
          onCreateWorkflow={() => setShowCreateWorkflow(true)}
          onDeleteWorkflow={handleDeleteWorkflow}
        />

        {/* Center: Canvas or empty state */}
        {selectedWorkflow ? (
          <div className="flex-1 relative overflow-hidden">
            <AgentGraphCanvas
              workflowId={selectedWorkflow.id}
              onAddAgent={() => setShowAddAgent(true)}
              onAddEdge={() => setShowAddEdge(true)}
            />

            {selectedWorkflow && (
              <AgentChatPanel workflowId={selectedWorkflow.id} />
            )}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-600">
            <div className="text-center">
              <p className="text-base">No workflow selected</p>
              <p className="text-sm mt-1">Select a workflow from the left panel or create a new one.</p>
            </div>
          </div>
        )}

        {/* Right: Inspector or Run Panel */}
        {selectedWorkflow && showRunPanel ? (
          <WorkflowRunPanel
            workflowId={selectedWorkflow.id}
            onStartRun={() => setShowRunDialog(true)}
          />
        ) : selectedWorkflow ? (
          <AgentInspector
            workflowId={selectedWorkflow.id}
            onEditAgent={(agentId) => setEditAgentId(agentId)}
            onDeleteAgent={handleDeleteAgent}
            onEditEdge={(index) => setEditEdgeIndex(index)}
            onDeleteEdge={handleDeleteEdge}
          />
        ) : null}
      </div>

      {/* Dialogs */}
      {showRunDialog && selectedWorkflow && (
        <RunWorkflowDialog
          workflow={selectedWorkflow}
          onConfirm={handleStartRun}
          onCancel={() => setShowRunDialog(false)}
        />
      )}

      {showCreateWorkflow && (
        <WorkflowCreateDialog
          onConfirm={handleCreateWorkflow}
          onCancel={() => setShowCreateWorkflow(false)}
        />
      )}

      {showAddAgent && selectedWorkflow && (
        <AgentNodeDialog
          existingIds={selectedWorkflow.agents.map((a) => a.id)}
          onConfirm={handleAddAgent}
          onCancel={() => setShowAddAgent(false)}
        />
      )}

      {editAgentId && editingAgent && (
        <AgentNodeDialog
          initial={editingAgent}
          existingIds={selectedWorkflow?.agents.map((a) => a.id) || []}
          onConfirm={handleUpdateAgent}
          onCancel={() => setEditAgentId(null)}
        />
      )}

      {showAddEdge && selectedWorkflow && (
        <AgentEdgeDialog
          agents={selectedWorkflow.agents}
          onConfirm={handleAddEdge}
          onCancel={() => setShowAddEdge(false)}
        />
      )}

      {editEdgeIndex !== null && editingEdge && selectedWorkflow && (
        <AgentEdgeDialog
          agents={selectedWorkflow.agents}
          initial={editingEdge}
          onConfirm={(edge) => handleUpdateEdge(editEdgeIndex, edge)}
          onCancel={() => setEditEdgeIndex(null)}
        />
      )}
    </div>
  );
}
