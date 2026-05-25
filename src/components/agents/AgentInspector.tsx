import { Pencil, Trash2, ArrowRight } from 'lucide-react';
import { useAgentsStore } from '../../stores/agentsStore';

interface AgentInspectorProps {
  workflowId: string;
  onEditAgent: (agentId: string) => void;
  onDeleteAgent: (agentId: string) => void;
  onEditEdge: (index: number) => void;
  onDeleteEdge: (index: number) => void;
}

const ROLE_COLORS: Record<string, string> = {
  product: 'text-purple-400',
  engineer: 'text-blue-400',
  qa: 'text-green-400',
  analyst: 'text-yellow-400',
  reviewer: 'text-orange-400',
  orchestrator: 'text-red-400',
};

function InspectorSection({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 pt-1">
      <span className="text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
        {title}
      </span>
      <div className="flex-1 h-px bg-gray-800" />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</label>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}

export function AgentInspector({
  workflowId,
  onEditAgent,
  onDeleteAgent,
  onEditEdge,
  onDeleteEdge,
}: AgentInspectorProps) {
  const workflows = useAgentsStore((s) => s.workflows);
  const selectedAgentId = useAgentsStore((s) => s.selectedAgentId);
  const selectedEdgeIndex = useAgentsStore((s) => s.selectedEdgeIndex);

  const workflow = workflows.find((w) => w.id === workflowId);
  if (!workflow) return null;

  const selectedAgent = selectedAgentId
    ? workflow.agents.find((a) => a.id === selectedAgentId)
    : null;

  const selectedEdge =
    selectedEdgeIndex !== null ? workflow.edges[selectedEdgeIndex] : null;

  const agentById = (id: string) => workflow.agents.find((a) => a.id === id);

  if (!selectedAgent && !selectedEdge) {
    return (
      <div className="w-64 shrink-0 bg-gray-900 border-l border-gray-800 flex flex-col">
        <div className="h-12 flex items-center px-4 border-b border-gray-800 shrink-0">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Inspector</span>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-600 text-sm text-center px-4">
            Select an agent or connection to inspect
          </p>
        </div>
      </div>
    );
  }

  const isSpecialNode = selectedAgent?.kind === 'start' || selectedAgent?.kind === 'end';

  return (
    <div className="w-64 shrink-0 bg-gray-900 border-l border-gray-800 flex flex-col overflow-hidden">
      <div className="h-12 flex items-center justify-between px-4 border-b border-gray-800 shrink-0">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
          {selectedAgent
            ? selectedAgent.kind === 'start' ? 'Start Node'
              : selectedAgent.kind === 'end' ? 'End Node'
              : 'Agent'
            : 'Connection'}
        </span>
        {selectedAgent && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => onEditAgent(selectedAgent.id)}
              className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
              title="Edit agent"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDeleteAgent(selectedAgent.id)}
              className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-800 rounded transition-colors"
              title="Delete agent"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {selectedEdge && selectedEdgeIndex !== null && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => onEditEdge(selectedEdgeIndex)}
              className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
              title="Edit connection"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDeleteEdge(selectedEdgeIndex)}
              className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-800 rounded transition-colors"
              title="Delete connection"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">

        {/* ── Agent / Node ── */}
        {selectedAgent && (
          <>
            {/* Name + kind badge + role */}
            <div>
              <div className="flex items-center gap-2">
                <p className="text-gray-200 font-medium text-sm">{selectedAgent.name}</p>
                {selectedAgent.kind && selectedAgent.kind !== 'agent' && (
                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                    selectedAgent.kind === 'start'
                      ? 'bg-green-900/60 text-green-400'
                      : 'bg-red-900/60 text-red-400'
                  }`}>
                    {selectedAgent.kind}
                  </span>
                )}
              </div>
              {selectedAgent.role && (
                <p className={`text-xs mt-0.5 ${ROLE_COLORS[selectedAgent.role] || 'text-gray-400'}`}>
                  {selectedAgent.role}
                </p>
              )}
            </div>

            <Field label="ID">
              <p className="text-xs text-gray-400 font-mono break-all">{selectedAgent.id}</p>
            </Field>

            {selectedAgent.description && (
              <Field label="Description">
                <p className="text-sm text-gray-300 leading-relaxed">{selectedAgent.description}</p>
              </Field>
            )}

            {!isSpecialNode && (
              <>
                {/* I/O Contracts */}
                {(selectedAgent.inputDescription || selectedAgent.outputDescription) && (
                  <>
                    <InspectorSection title="I/O" />
                    {selectedAgent.inputDescription && (
                      <Field label="Input">
                        <p className="text-xs text-gray-300 leading-relaxed">{selectedAgent.inputDescription}</p>
                      </Field>
                    )}
                    {selectedAgent.outputDescription && (
                      <Field label="Output">
                        <p className="text-xs text-gray-300 leading-relaxed">{selectedAgent.outputDescription}</p>
                      </Field>
                    )}
                  </>
                )}

                {/* Execution */}
                {(selectedAgent.model || selectedAgent.maxTokens != null ||
                  selectedAgent.temperature != null || selectedAgent.timeout ||
                  selectedAgent.onError) && (
                  <>
                    <InspectorSection title="Execution" />
                    {selectedAgent.model && (
                      <Field label="Model">
                        <p className="text-xs text-gray-300 font-mono">{selectedAgent.model}</p>
                      </Field>
                    )}
                    <div className="flex gap-4">
                      {selectedAgent.temperature != null && (
                        <Field label="Temp">
                          <p className="text-xs text-gray-300">{selectedAgent.temperature.toFixed(2)}</p>
                        </Field>
                      )}
                      {selectedAgent.maxTokens != null && (
                        <Field label="Max Tokens">
                          <p className="text-xs text-gray-300">{selectedAgent.maxTokens.toLocaleString()}</p>
                        </Field>
                      )}
                      {selectedAgent.timeout != null && (
                        <Field label="Timeout">
                          <p className="text-xs text-gray-300">{selectedAgent.timeout}s</p>
                        </Field>
                      )}
                    </div>
                    {selectedAgent.onError && (
                      <Field label="On Error">
                        <span className="text-xs bg-gray-800 text-gray-300 px-1.5 py-0.5 rounded font-mono">
                          {selectedAgent.onError}
                        </span>
                        {selectedAgent.onError === 'retry' && selectedAgent.retryPolicy && (
                          <p className="text-xs text-gray-500 mt-1">
                            {selectedAgent.retryPolicy.maxRetries}× retry
                            {selectedAgent.retryPolicy.delayMs
                              ? `, ${selectedAgent.retryPolicy.delayMs}ms delay`
                              : ''}
                          </p>
                        )}
                      </Field>
                    )}
                  </>
                )}

                {/* Human Review */}
                {selectedAgent.humanReview && selectedAgent.humanReview !== 'none' && (
                  <>
                    <InspectorSection title="Human Review" />
                    <Field label="Approval">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                        selectedAgent.humanReview === 'both'
                          ? 'bg-purple-900/60 text-purple-300'
                          : 'bg-blue-900/60 text-blue-300'
                      }`}>
                        {selectedAgent.humanReview}
                      </span>
                    </Field>
                  </>
                )}

                {/* System Prompt */}
                {selectedAgent.systemPrompt && (
                  <>
                    <InspectorSection title="System Prompt" />
                    <pre className="text-xs text-gray-400 whitespace-pre-wrap font-mono leading-relaxed bg-gray-800 rounded p-2 max-h-48 overflow-y-auto">
                      {selectedAgent.systemPrompt}
                    </pre>
                  </>
                )}

                {/* Tools */}
                {selectedAgent.tools && selectedAgent.tools.length > 0 && (
                  <>
                    <InspectorSection title="Tools" />
                    <div className="flex flex-wrap gap-1">
                      {selectedAgent.tools.map((t) => (
                        <span key={t} className="text-xs bg-gray-800 text-gray-300 px-1.5 py-0.5 rounded font-mono">
                          {t}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}

        {/* ── Edge ── */}
        {selectedEdge && (
          <>
            {/* From → To */}
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-300 font-medium truncate">
                {agentById(selectedEdge.from)?.name || selectedEdge.from}
              </span>
              <ArrowRight className="w-4 h-4 text-gray-500 shrink-0" />
              <span className="text-gray-300 font-medium truncate">
                {agentById(selectedEdge.to)?.name || selectedEdge.to}
              </span>
            </div>

            {/* Routing */}
            <InspectorSection title="Routing" />

            {selectedEdge.trigger && (
              <Field label="Trigger">
                <span className={`text-xs px-1.5 py-0.5 rounded font-mono font-medium ${
                  selectedEdge.trigger === 'on_failure'
                    ? 'bg-red-900/60 text-red-300'
                    : selectedEdge.trigger === 'on_success'
                    ? 'bg-green-900/60 text-green-300'
                    : selectedEdge.trigger === 'on_condition'
                    ? 'bg-yellow-900/60 text-yellow-300'
                    : 'bg-gray-800 text-gray-300'
                }`}>
                  {selectedEdge.trigger}
                </span>
              </Field>
            )}

            {/* Legacy condition */}
            {!selectedEdge.trigger && selectedEdge.condition && (
              <Field label="Condition">
                <span className="text-xs bg-gray-800 text-blue-300 font-mono px-1.5 py-0.5 rounded">
                  {selectedEdge.condition}
                </span>
              </Field>
            )}

            {selectedEdge.conditionExpr && (
              <Field label="Expression">
                <p className="text-xs text-yellow-300 font-mono bg-gray-800 px-2 py-1 rounded break-all">
                  {selectedEdge.conditionExpr}
                </p>
              </Field>
            )}

            {/* Context */}
            {(selectedEdge.passContext || selectedEdge.handoffPrompt) && (
              <InspectorSection title="Context" />
            )}

            {selectedEdge.passContext && (
              <Field label="Pass Context">
                <span className="text-xs bg-gray-800 text-gray-300 px-1.5 py-0.5 rounded font-mono">
                  {selectedEdge.passContext}
                </span>
              </Field>
            )}

            {selectedEdge.handoffPrompt && (
              <Field label="Handoff Prompt">
                <p className="text-xs text-gray-300 leading-relaxed bg-gray-800 rounded p-2 max-h-32 overflow-y-auto">
                  {selectedEdge.handoffPrompt}
                </p>
              </Field>
            )}

            {/* Meta */}
            {(selectedEdge.label || selectedEdge.description) && (
              <InspectorSection title="Meta" />
            )}

            {selectedEdge.label && (
              <Field label="Label">
                <p className="text-sm text-gray-300">{selectedEdge.label}</p>
              </Field>
            )}

            {selectedEdge.description && (
              <Field label="Description">
                <p className="text-sm text-gray-300 leading-relaxed">{selectedEdge.description}</p>
              </Field>
            )}

            <div className="space-y-2 pt-1">
              <Field label="Source ID">
                <p className="text-xs text-gray-500 font-mono">{selectedEdge.from}</p>
              </Field>
              <Field label="Target ID">
                <p className="text-xs text-gray-500 font-mono">{selectedEdge.to}</p>
              </Field>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
