import { useState } from 'react';
import { X } from 'lucide-react';
import type { AgentNode } from '../../types/agents';

const ROLES = ['', 'product', 'engineer', 'qa', 'analyst', 'reviewer', 'orchestrator'];
const MODELS = [
  '',
  'claude-opus-4-6',
  'claude-sonnet-4-6',
  'claude-haiku-4-5-20251001',
];

type NodeKind = 'agent' | 'start' | 'end';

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

interface AgentNodeDialogProps {
  initial?: Partial<AgentNode>;
  existingIds?: string[];
  onConfirm: (agent: AgentNode) => void;
  onCancel: () => void;
}

export function AgentNodeDialog({ initial, existingIds = [], onConfirm, onCancel }: AgentNodeDialogProps) {
  const isEdit = !!initial?.id;

  const [nodeKind, setNodeKind] = useState<NodeKind>(initial?.kind || 'agent');
  const [id, setId] = useState(initial?.id || '');
  const [name, setName] = useState(initial?.name || '');
  const [role, setRole] = useState(initial?.role || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [model, setModel] = useState(initial?.model || '');
  const [systemPrompt, setSystemPrompt] = useState(initial?.systemPrompt || '');
  const [maxTokens, setMaxTokens] = useState(initial?.maxTokens?.toString() || '');
  const [idError, setIdError] = useState('');

  // I/O
  const [inputDescription, setInputDescription] = useState(initial?.inputDescription || '');
  const [outputDescription, setOutputDescription] = useState(initial?.outputDescription || '');

  // Execution
  const [temperature, setTemperature] = useState<number>(initial?.temperature ?? 1.0);
  const [timeout, setTimeout_] = useState(initial?.timeout?.toString() || '');
  const [onError, setOnError] = useState<AgentNode['onError']>(initial?.onError || 'stop');
  const [retryMaxRetries, setRetryMaxRetries] = useState(initial?.retryPolicy?.maxRetries?.toString() || '3');
  const [retryDelayMs, setRetryDelayMs] = useState(initial?.retryPolicy?.delayMs?.toString() || '');

  // Human review
  const [humanReview, setHumanReview] = useState<AgentNode['humanReview']>(initial?.humanReview || 'none');

  const isSpecialNode = nodeKind === 'start' || nodeKind === 'end';

  const handleKindChange = (kind: NodeKind) => {
    setNodeKind(kind);
    setIdError('');
    if (!isEdit) {
      if (kind === 'start') {
        setName('Start');
        setId('node.start');
      } else if (kind === 'end') {
        setName('End');
        setId('node.end');
      } else {
        setName('');
        setId('');
      }
    }
  };

  const handleNameChange = (v: string) => {
    setName(v);
    if (!isEdit && nodeKind === 'agent' && !id) {
      const slug = v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      setId(slug ? `agent.${slug}` : '');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedId = id.trim();
    const trimmedName = name.trim();
    if (!trimmedId || !trimmedName) return;

    if (!isEdit && existingIds.includes(trimmedId)) {
      setIdError('A node with this ID already exists');
      return;
    }

    const agent: AgentNode = {
      id: trimmedId,
      name: trimmedName,
      kind: nodeKind,
    };

    if (description.trim()) agent.description = description.trim();

    if (!isSpecialNode) {
      if (role) agent.role = role;
      if (model) agent.model = model;
      if (systemPrompt.trim()) agent.systemPrompt = systemPrompt.trim();
      if (maxTokens.trim()) {
        const n = parseInt(maxTokens, 10);
        if (!isNaN(n) && n > 0) agent.maxTokens = n;
      }

      // I/O
      if (inputDescription.trim()) agent.inputDescription = inputDescription.trim();
      if (outputDescription.trim()) agent.outputDescription = outputDescription.trim();

      // Execution
      agent.temperature = temperature;
      if (timeout.trim()) {
        const n = parseInt(timeout, 10);
        if (!isNaN(n) && n > 0) agent.timeout = n;
      }
      if (onError) agent.onError = onError;
      if (onError === 'retry') {
        const max = parseInt(retryMaxRetries, 10);
        agent.retryPolicy = { maxRetries: isNaN(max) ? 3 : max };
        if (retryDelayMs.trim()) {
          const delay = parseInt(retryDelayMs, 10);
          if (!isNaN(delay) && delay > 0) agent.retryPolicy.delayMs = delay;
        }
      }

      // Human review
      if (humanReview && humanReview !== 'none') agent.humanReview = humanReview;
    }

    onConfirm(agent);
  };

  const title = isEdit
    ? `Edit ${nodeKind === 'start' ? 'Start' : nodeKind === 'end' ? 'End' : 'Agent'}`
    : 'Add Node';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
      <div className="bg-gray-900 border border-gray-700 rounded-lg shadow-2xl w-full max-w-xl mx-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800 shrink-0">
          <h2 className="text-base font-semibold text-gray-200">{title}</h2>
          <button
            onClick={onCancel}
            className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="px-5 py-4 space-y-4">

            {/* Node type selector */}
            {!isEdit && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Node Type</label>
                <div className="flex gap-2">
                  {(['agent', 'start', 'end'] as NodeKind[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleKindChange(k)}
                      className={`flex-1 py-1.5 text-sm rounded border transition-colors capitalize ${
                        nodeKind === k
                          ? k === 'start'
                            ? 'bg-green-700 border-green-500 text-white'
                            : k === 'end'
                            ? 'bg-red-700 border-red-500 text-white'
                            : 'bg-blue-700 border-blue-500 text-white'
                          : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-gray-200 hover:border-gray-600'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Identity ── */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder={isSpecialNode ? (nodeKind === 'start' ? 'Start' : 'End') : 'e.g. Builder'}
                  autoFocus
                  className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600"
                />
              </div>
              {!isSpecialNode && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r || '— none —'}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                ID <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={id}
                onChange={(e) => { setId(e.target.value); setIdError(''); }}
                placeholder={
                  nodeKind === 'start' ? 'node.start'
                  : nodeKind === 'end' ? 'node.end'
                  : 'e.g. agent.builder'
                }
                disabled={isEdit}
                className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600 disabled:opacity-60 disabled:cursor-not-allowed font-mono"
              />
              {idError && <p className="text-red-400 text-xs mt-1">{idError}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={isSpecialNode ? 'Optional description' : 'What does this agent do?'}
                className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600"
              />
            </div>

            {!isSpecialNode && (
              <>
                {/* ── I/O Contracts ── */}
                <SectionDivider title="I/O Contracts" />

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Input</label>
                  <textarea
                    value={inputDescription}
                    onChange={(e) => setInputDescription(e.target.value)}
                    placeholder="What does this agent expect to receive? e.g. A YAML document and a list of validation errors"
                    rows={2}
                    className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Output</label>
                  <textarea
                    value={outputDescription}
                    onChange={(e) => setOutputDescription(e.target.value)}
                    placeholder="What does this agent produce? e.g. A revised YAML with fixes applied plus a summary of changes"
                    rows={2}
                    className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600 resize-none"
                  />
                </div>

                {/* ── Execution ── */}
                <SectionDivider title="Execution" />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Model</label>
                    <select
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none"
                    >
                      {MODELS.map((m) => (
                        <option key={m} value={m}>{m || '— default —'}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Max Tokens</label>
                    <input
                      type="number"
                      value={maxTokens}
                      onChange={(e) => setMaxTokens(e.target.value)}
                      placeholder="e.g. 32768"
                      min={1}
                      className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                      Temperature
                      <span className="ml-2 text-xs text-gray-500 font-normal">
                        {temperature.toFixed(2)}
                      </span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={temperature}
                      onChange={(e) => setTemperature(parseFloat(e.target.value))}
                      className="w-full accent-blue-500 mt-1.5"
                    />
                    <div className="flex justify-between text-xs text-gray-600 mt-0.5">
                      <span>precise</span>
                      <span>creative</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Timeout (s)</label>
                    <input
                      type="number"
                      value={timeout}
                      onChange={(e) => setTimeout_(e.target.value)}
                      placeholder="e.g. 300"
                      min={1}
                      className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">On Error</label>
                  <div className="flex gap-2">
                    {(['stop', 'retry', 'skip', 'route'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setOnError(v)}
                        className={`flex-1 py-1.5 text-xs rounded border transition-colors capitalize ${
                          onError === v
                            ? 'bg-gray-700 border-gray-500 text-gray-200'
                            : 'bg-gray-800 border-gray-700 text-gray-500 hover:text-gray-300 hover:border-gray-600'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    {onError === 'stop' && 'Halt the workflow immediately on failure.'}
                    {onError === 'retry' && 'Retry this agent before failing.'}
                    {onError === 'skip' && 'Skip this agent and continue to the next.'}
                    {onError === 'route' && 'Follow the on_failure edge to a recovery agent.'}
                  </p>
                </div>

                {onError === 'retry' && (
                  <div className="grid grid-cols-2 gap-4 pl-3 border-l-2 border-gray-700">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">Max Retries</label>
                      <input
                        type="number"
                        value={retryMaxRetries}
                        onChange={(e) => setRetryMaxRetries(e.target.value)}
                        min={1}
                        max={10}
                        className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">Delay (ms)</label>
                      <input
                        type="number"
                        value={retryDelayMs}
                        onChange={(e) => setRetryDelayMs(e.target.value)}
                        placeholder="e.g. 1000"
                        min={0}
                        className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600"
                      />
                    </div>
                  </div>
                )}

                {/* ── Human Review ── */}
                <SectionDivider title="Human Review" />

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Pause for approval</label>
                  <div className="flex gap-2">
                    {(['none', 'before', 'after', 'both'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setHumanReview(v)}
                        className={`flex-1 py-1.5 text-xs rounded border transition-colors capitalize ${
                          humanReview === v
                            ? 'bg-gray-700 border-gray-500 text-gray-200'
                            : 'bg-gray-800 border-gray-700 text-gray-500 hover:text-gray-300 hover:border-gray-600'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    {humanReview === 'none' && 'Run without human intervention.'}
                    {humanReview === 'before' && 'Pause and await approval before this agent runs.'}
                    {humanReview === 'after' && 'Pause and await approval after this agent completes.'}
                    {humanReview === 'both' && 'Pause for approval before and after this agent runs.'}
                  </p>
                </div>

                {/* ── System Prompt ── */}
                <SectionDivider title="System Prompt" />

                <div>
                  <textarea
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.target.value)}
                    placeholder="You are an expert..."
                    rows={6}
                    className="w-full bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600 resize-none font-mono"
                  />
                </div>
              </>
            )}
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
              disabled={!id.trim() || !name.trim()}
              className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {isEdit ? 'Save Changes' : 'Add Node'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
