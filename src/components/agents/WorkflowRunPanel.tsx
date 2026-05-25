import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square, CheckCircle, XCircle, Clock, SkipForward, RefreshCw, ThumbsUp, ThumbsDown } from 'lucide-react';
import { useRunStore } from '../../stores/runStore';
import { useAgentsStore } from '../../stores/agentsStore';
import type { WorkflowRun, AgentRunState, RunStatus, AgentRunStatus } from '../../types/runs';

interface WorkflowRunPanelProps {
  workflowId: string;
  onStartRun: () => void;
}

// ─── Status helpers ───────────────────────────────────────────────────────────

const RUN_STATUS_STYLES: Record<RunStatus, string> = {
  pending:        'bg-gray-800 text-gray-400',
  running:        'bg-blue-900/60 text-blue-300',
  waiting_review: 'bg-yellow-900/60 text-yellow-300',
  completed:      'bg-green-900/60 text-green-300',
  failed:         'bg-red-900/60 text-red-300',
  cancelled:      'bg-gray-800 text-gray-500',
};

const AGENT_STATUS_ICON: Record<AgentRunStatus, React.ReactNode> = {
  pending:        <Clock className="w-3.5 h-3.5 text-gray-600" />,
  running:        <span className="w-3.5 h-3.5 rounded-full border-2 border-blue-400 border-t-transparent animate-spin block" />,
  waiting_review: <Clock className="w-3.5 h-3.5 text-yellow-400" />,
  completed:      <CheckCircle className="w-3.5 h-3.5 text-green-400" />,
  failed:         <XCircle className="w-3.5 h-3.5 text-red-400" />,
  skipped:        <SkipForward className="w-3.5 h-3.5 text-gray-500" />,
  retrying:       <RefreshCw className="w-3.5 h-3.5 text-orange-400 animate-spin" />,
};

const AGENT_STATUS_LABEL: Record<AgentRunStatus, string> = {
  pending:        'Pending',
  running:        'Running…',
  waiting_review: 'Review',
  completed:      'Done',
  failed:         'Failed',
  skipped:        'Skipped',
  retrying:       'Retrying…',
};

function relativeTime(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

function duration(start: string, end?: string): string {
  const ms = new Date(end ?? Date.now()).getTime() - new Date(start).getTime();
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
}

// ─── Log pane ─────────────────────────────────────────────────────────────────

function AgentLog({ agentRun }: { agentRun: AgentRunState }) {
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [agentRun.log.length]);

  return (
    <div className="flex-1 overflow-y-auto bg-gray-950 rounded border border-gray-800 p-2 font-mono text-xs text-gray-400 min-h-0">
      {agentRun.log.length === 0 ? (
        <p className="text-gray-700">No output yet…</p>
      ) : (
        agentRun.log.map((line, i) => (
          <div key={i} className="leading-relaxed whitespace-pre-wrap break-all">{line}</div>
        ))
      )}
      <div ref={bottomRef} />
    </div>
  );
}

// ─── Run list item ────────────────────────────────────────────────────────────

function RunListItem({
  run,
  selected,
  onClick,
}: {
  run: WorkflowRun;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2.5 border-b border-gray-800 hover:bg-gray-800/50 transition-colors ${
        selected ? 'bg-gray-800' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-gray-300 font-medium truncate flex-1">
          {run.workflowName}
        </span>
        <span className={`text-xs px-1.5 py-0.5 rounded font-medium shrink-0 ${RUN_STATUS_STYLES[run.status]}`}>
          {run.status === 'waiting_review' ? 'review' : run.status}
        </span>
      </div>
      <div className="text-xs text-gray-600 mt-0.5">
        {relativeTime(run.startedAt)}
        {run.completedAt && ` · ${duration(run.startedAt, run.completedAt)}`}
      </div>
    </button>
  );
}

// ─── Main panel ───────────────────────────────────────────────────────────────

export function WorkflowRunPanel({ workflowId, onStartRun }: WorkflowRunPanelProps) {
  const allRuns = useRunStore((s) => s.runs);
  const runs = useMemo(() => allRuns.filter((r) => r.workflowId === workflowId), [allRuns, workflowId]);
  const selectedRunId = useRunStore((s) => s.selectedRunId);
  const selectRun = useRunStore((s) => s.selectRun);
  const cancelRun = useRunStore((s) => s.cancelRun);
  const approveReview = useRunStore((s) => s.approveReview);
  const rejectReview = useRunStore((s) => s.rejectReview);

  const workflow = useAgentsStore((s) => s.workflows.find((w) => w.id === workflowId));

  // Which agent's log is being viewed
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  const selectedRun = runs.find((r) => r.id === selectedRunId) ?? null;
  const isActive = selectedRun?.status === 'running' || selectedRun?.status === 'waiting_review';

  // Auto-select the active agent in the log pane
  const currentAgentId = selectedRun?.currentAgentId ?? null;
  useEffect(() => {
    if (currentAgentId) {
      setSelectedAgentId(currentAgentId);
    }
  }, [currentAgentId]);

  // Build an ordered agent list from the workflow + run state
  const agentList = workflow?.agents.filter((a) => a.kind !== 'start' && a.kind !== 'end') ?? [];

  const loggedAgent = selectedAgentId ? selectedRun?.agentRuns[selectedAgentId] : null;

  // The agent currently waiting for review
  const reviewAgent =
    selectedRun?.status === 'waiting_review'
      ? Object.values(selectedRun.agentRuns).find((ar) => ar.status === 'waiting_review')
      : null;

  return (
    <div className="w-72 shrink-0 bg-gray-900 border-l border-gray-800 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="h-12 flex items-center justify-between px-4 border-b border-gray-800 shrink-0">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Runs</span>
        <button
          onClick={onStartRun}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs bg-green-700 hover:bg-green-600 text-white rounded transition-colors"
        >
          <Play className="w-3 h-3" />
          Run
        </button>
      </div>

      {/* Run list */}
      <div className="max-h-40 overflow-y-auto shrink-0 border-b border-gray-800">
        {runs.length === 0 ? (
          <p className="text-xs text-gray-600 text-center py-4">No runs yet</p>
        ) : (
          runs.map((run) => (
            <RunListItem
              key={run.id}
              run={run}
              selected={run.id === selectedRunId}
              onClick={() => selectRun(run.id)}
            />
          ))
        )}
      </div>

      {/* Run detail */}
      {selectedRun ? (
        <div className="flex-1 flex flex-col overflow-hidden min-h-0">
          {/* Run header */}
          <div className="px-3 py-2 border-b border-gray-800 shrink-0">
            <div className="flex items-center justify-between">
              <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${RUN_STATUS_STYLES[selectedRun.status]}`}>
                {selectedRun.status === 'waiting_review' ? 'awaiting review' : selectedRun.status}
              </span>
              {isActive && (
                <button
                  onClick={() => cancelRun(selectedRun.id)}
                  className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-400 transition-colors"
                >
                  <Square className="w-3 h-3" />
                  Cancel
                </button>
              )}
            </div>
            {selectedRun.error && (
              <p className="text-xs text-red-400 mt-1 leading-relaxed">{selectedRun.error}</p>
            )}
          </div>

          {/* Per-agent status */}
          <div className="shrink-0 border-b border-gray-800">
            {agentList.map((agent) => {
              const ar = selectedRun.agentRuns[agent.id];
              const status: AgentRunStatus = ar?.status ?? 'pending';
              const isCurrent = selectedRun.currentAgentId === agent.id;
              const isViewing = selectedAgentId === agent.id;

              return (
                <button
                  key={agent.id}
                  onClick={() => setSelectedAgentId(isViewing ? null : agent.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-gray-800/50 transition-colors border-b border-gray-800/50 last:border-0 ${
                    isViewing ? 'bg-gray-800/50' : ''
                  }`}
                >
                  {AGENT_STATUS_ICON[status]}
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-medium truncate ${isCurrent ? 'text-blue-300' : 'text-gray-300'}`}>
                      {agent.name}
                    </p>
                    {ar?.startedAt && (
                      <p className="text-xs text-gray-600">
                        {duration(ar.startedAt, ar.completedAt)}
                        {ar.retryCount > 0 && ` · retry ${ar.retryCount}`}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-gray-600 shrink-0">
                    {AGENT_STATUS_LABEL[status]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Log pane */}
          {loggedAgent && (
            <div className="flex-1 flex flex-col px-3 py-2 min-h-0 gap-1">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide shrink-0">
                {loggedAgent.agentName} — Log
              </p>
              <AgentLog agentRun={loggedAgent} />
              {loggedAgent.error && (
                <p className="text-xs text-red-400 shrink-0 leading-relaxed">{loggedAgent.error}</p>
              )}
            </div>
          )}

          {/* Human review controls */}
          {reviewAgent && (
            <div className="shrink-0 border-t border-gray-800 px-3 py-3 bg-yellow-900/10">
              <p className="text-xs text-yellow-300 font-medium mb-1">
                Review required: {reviewAgent.agentName}
              </p>
              <p className="text-xs text-gray-500 mb-2">
                Approve to continue the workflow, or reject to cancel it.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => approveReview(selectedRun.id, reviewAgent.agentId)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs bg-green-700 hover:bg-green-600 text-white rounded transition-colors"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  Approve
                </button>
                <button
                  onClick={() => rejectReview(selectedRun.id, reviewAgent.agentId)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs bg-red-800 hover:bg-red-700 text-white rounded transition-colors"
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                  Reject
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-xs text-gray-600 text-center px-4">
            Select a run to see details
          </p>
        </div>
      )}
    </div>
  );
}
