import { useState } from 'react';
import { X, Play } from 'lucide-react';
import type { AgentWorkflow } from '../../types/agents';

interface RunWorkflowDialogProps {
  workflow: AgentWorkflow;
  onConfirm: (initialInput: string) => void;
  onCancel: () => void;
}

export function RunWorkflowDialog({ workflow, onConfirm, onCancel }: RunWorkflowDialogProps) {
  const [input, setInput] = useState('');

  const hasStart = workflow.agents.some((a) => a.kind === 'start');
  const hasEnd = workflow.agents.some((a) => a.kind === 'end');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(input);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
      <div className="bg-gray-900 border border-gray-700 rounded-lg shadow-2xl w-full max-w-lg mx-4 flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <div>
            <h2 className="text-base font-semibold text-gray-200 flex items-center gap-2">
              <Play className="w-4 h-4 text-green-400" />
              Run Workflow
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">{workflow.name}</p>
          </div>
          <button
            onClick={onCancel}
            className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          {/* Validation warnings */}
          {!hasStart && (
            <div className="text-xs text-red-400 bg-red-900/20 border border-red-800 rounded px-3 py-2">
              This workflow has no start node. Add a start node before running.
            </div>
          )}
          {!hasEnd && (
            <div className="text-xs text-yellow-400 bg-yellow-900/20 border border-yellow-800 rounded px-3 py-2">
              This workflow has no end node. It will run until no matching edges remain.
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Initial Input
            </label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter the initial context, task, or data to pass to the first agent..."
              rows={6}
              autoFocus
              className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600 resize-none"
            />
            <p className="text-xs text-gray-600 mt-1">
              This will be passed to the first agent after the start node.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-1.5 text-sm text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!hasStart}
              className="px-4 py-1.5 text-sm bg-green-700 text-white rounded hover:bg-green-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" />
              Run
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
