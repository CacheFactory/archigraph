import { useState } from 'react';
import { X } from 'lucide-react';
import type { AgentEdge, AgentNode } from '../../types/agents';

function SectionDivider({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 pt-1">
      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
        {title}
      </span>
      <div className="flex-1 h-px bg-gray-800" />
    </div>
  );
}

const PASS_CONTEXT_OPTIONS: { value: AgentEdge['passContext']; label: string; description: string }[] = [
  { value: 'full', label: 'Full', description: 'Entire conversation history' },
  { value: 'summary', label: 'Summary', description: 'Condensed summary of prior context' },
  { value: 'output_only', label: 'Output only', description: 'Only the direct output of the source agent' },
];

interface AgentEdgeDialogProps {
  agents: AgentNode[];
  initial?: Partial<AgentEdge>;
  onConfirm: (edge: AgentEdge) => void;
  onCancel: () => void;
}

export function AgentEdgeDialog({ agents, initial, onConfirm, onCancel }: AgentEdgeDialogProps) {
  const isEdit = !!(initial?.from && initial?.to);

  const [from, setFrom] = useState(initial?.from || (agents[0]?.id || ''));
  const [to, setTo] = useState(initial?.to || (agents[1]?.id || agents[0]?.id || ''));

  // Routing — migrate legacy condition field on open
  const inferredTrigger = (initial?.trigger ||
    (initial?.condition === 'on_success' ? 'on_success' :
     initial?.condition === 'on_error' ? 'on_failure' :
     initial?.condition === 'always' ? 'always' : 'always')
  ) as AgentEdge['trigger'];
  const [trigger, setTrigger] = useState<AgentEdge['trigger']>(inferredTrigger);
  const [conditionExpr, setConditionExpr] = useState(initial?.conditionExpr || '');

  // Context
  const [passContext, setPassContext] = useState<AgentEdge['passContext']>(initial?.passContext || 'full');
  const [handoffPrompt, setHandoffPrompt] = useState(initial?.handoffPrompt || '');

  // Meta
  const [label, setLabel] = useState(initial?.label || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!from || !to) {
      setError('Please select both source and target agents');
      return;
    }
    if (from === to) {
      setError('Source and target must be different');
      return;
    }

    const edge: AgentEdge = { from, to };

    // Routing
    if (trigger) edge.trigger = trigger;
    if (trigger === 'on_condition' && conditionExpr.trim()) {
      edge.conditionExpr = conditionExpr.trim();
    }

    // Context
    if (passContext) edge.passContext = passContext;
    if (handoffPrompt.trim()) edge.handoffPrompt = handoffPrompt.trim();

    // Meta
    if (label.trim()) edge.label = label.trim();
    if (description.trim()) edge.description = description.trim();

    onConfirm(edge);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
      <div className="bg-gray-900 border border-gray-700 rounded-lg shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800 shrink-0">
          <h2 className="text-base font-semibold text-gray-200">
            {isEdit ? 'Edit Connection' : 'Add Connection'}
          </h2>
          <button
            onClick={onCancel}
            className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="px-5 py-4 space-y-4">

            {/* From / To */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  From <span className="text-red-400">*</span>
                </label>
                <select
                  value={from}
                  onChange={(e) => { setFrom(e.target.value); setError(''); }}
                  disabled={isEdit}
                  className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <option value="">— select —</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  To <span className="text-red-400">*</span>
                </label>
                <select
                  value={to}
                  onChange={(e) => { setTo(e.target.value); setError(''); }}
                  disabled={isEdit}
                  className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <option value="">— select —</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {error && <p className="text-red-400 text-xs">{error}</p>}

            {/* ── Routing ── */}
            <SectionDivider title="Routing" />

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Trigger</label>
              <div className="flex gap-2">
                {(['always', 'on_success', 'on_failure', 'on_condition'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setTrigger(v)}
                    className={`flex-1 py-1.5 text-xs rounded border transition-colors ${
                      trigger === v
                        ? v === 'on_failure'
                          ? 'bg-red-900/50 border-red-700 text-red-300'
                          : v === 'on_success'
                          ? 'bg-green-900/50 border-green-700 text-green-300'
                          : v === 'on_condition'
                          ? 'bg-yellow-900/50 border-yellow-700 text-yellow-300'
                          : 'bg-gray-700 border-gray-500 text-gray-200'
                        : 'bg-gray-800 border-gray-700 text-gray-500 hover:text-gray-300 hover:border-gray-600'
                    }`}
                  >
                    {v === 'on_success' ? 'success' :
                     v === 'on_failure' ? 'failure' :
                     v === 'on_condition' ? 'condition' : v}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-600 mt-1">
                {trigger === 'always' && 'Always follow this edge when the source completes.'}
                {trigger === 'on_success' && 'Follow only if the source agent succeeded.'}
                {trigger === 'on_failure' && 'Follow only if the source agent failed.'}
                {trigger === 'on_condition' && 'Follow when the condition expression evaluates to true.'}
              </p>
            </div>

            {trigger === 'on_condition' && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Condition Expression</label>
                <input
                  type="text"
                  value={conditionExpr}
                  onChange={(e) => setConditionExpr(e.target.value)}
                  placeholder='e.g. output.score > 0.8 or result.status === "approved"'
                  className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-yellow-700/50 focus:border-yellow-500 focus:outline-none placeholder-gray-600 font-mono"
                />
              </div>
            )}

            {/* ── Context ── */}
            <SectionDivider title="Context" />

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Pass Context</label>
              <div className="flex gap-2">
                {PASS_CONTEXT_OPTIONS.map(({ value, label: optLabel }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setPassContext(value)}
                    className={`flex-1 py-1.5 text-xs rounded border transition-colors ${
                      passContext === value
                        ? 'bg-gray-700 border-gray-500 text-gray-200'
                        : 'bg-gray-800 border-gray-700 text-gray-500 hover:text-gray-300 hover:border-gray-600'
                    }`}
                  >
                    {optLabel}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-600 mt-1">
                {PASS_CONTEXT_OPTIONS.find((o) => o.value === passContext)?.description}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Handoff Prompt</label>
              <textarea
                value={handoffPrompt}
                onChange={(e) => setHandoffPrompt(e.target.value)}
                placeholder="Instruction prepended to the next agent's context, e.g. The previous agent produced the following implementation. Review it for correctness and list any issues."
                rows={3}
                className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600 resize-none"
              />
            </div>

            {/* ── Meta ── */}
            <SectionDivider title="Meta" />

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Label</label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Short display label for the graph"
                className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe when and why this connection fires..."
                rows={2}
                className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600 resize-none"
              />
            </div>

          </div>

          <div className="flex justify-end gap-3 px-5 pb-4">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-1.5 text-sm text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!from || !to}
              className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {isEdit ? 'Save Changes' : 'Add Connection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
