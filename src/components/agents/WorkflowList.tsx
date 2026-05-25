import { useState } from 'react';
import { Plus, Trash2, ChevronRight } from 'lucide-react';
import { useAgentsStore } from '../../stores/agentsStore';
import type { AgentWorkflow } from '../../types/agents';

interface WorkflowListProps {
  onCreateWorkflow: () => void;
  onDeleteWorkflow: (id: string) => void;
}

export function WorkflowList({ onCreateWorkflow, onDeleteWorkflow }: WorkflowListProps) {
  const workflows = useAgentsStore((s) => s.workflows);
  const selectedWorkflowId = useAgentsStore((s) => s.selectedWorkflowId);
  const selectWorkflow = useAgentsStore((s) => s.selectWorkflow);
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <div className="w-56 shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col">
      {/* Header */}
      <div className="h-12 flex items-center justify-between px-3 border-b border-gray-800 shrink-0">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Workflows</span>
        <button
          onClick={onCreateWorkflow}
          className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
          title="New workflow"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto py-1">
        {workflows.length === 0 && (
          <div className="px-4 py-6 text-center text-gray-600 text-xs">
            <p>No workflows yet.</p>
            <button
              onClick={onCreateWorkflow}
              className="mt-2 text-blue-500 hover:text-blue-400 transition-colors"
            >
              Create one
            </button>
          </div>
        )}

        {workflows.map((workflow: AgentWorkflow) => (
          <div
            key={workflow.id}
            onMouseEnter={() => setHovered(workflow.id)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => selectWorkflow(workflow.id)}
            className={`group flex items-center justify-between px-3 py-2 cursor-pointer transition-colors ${
              selectedWorkflowId === workflow.id
                ? 'bg-blue-600/20 text-blue-300'
                : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <ChevronRight
                className={`w-3 h-3 shrink-0 transition-transform ${
                  selectedWorkflowId === workflow.id ? 'rotate-90 text-blue-400' : 'text-gray-600'
                }`}
              />
              <span className="text-sm truncate">{workflow.name}</span>
            </div>

            {hovered === workflow.id && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteWorkflow(workflow.id);
                }}
                className="p-1 text-gray-500 hover:text-red-400 rounded transition-colors shrink-0"
                title="Delete workflow"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
