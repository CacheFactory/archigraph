import { create } from 'zustand';
import type { WorkflowRun, RunIndexEntry } from '../types/runs';
import type { AgentWorkflow } from '../types/agents';
import { WorkflowRuntime } from '../lib/runtime/workflowRuntime';

// Active runtime instances live outside Zustand to avoid serialisation issues
const activeRuntimes = new Map<string, WorkflowRuntime>();

interface RunStore {
  runs: WorkflowRun[];
  selectedRunId: string | null;

  loadRuns: (projectDir: string) => Promise<void>;
  startRun: (workflow: AgentWorkflow, initialInput: string, projectDir: string) => Promise<string>;
  cancelRun: (runId: string) => void;
  approveReview: (runId: string, agentId: string) => void;
  rejectReview: (runId: string, agentId: string) => void;
  selectRun: (id: string | null) => void;
  _updateRun: (run: WorkflowRun) => void;
}

export const useRunStore = create<RunStore>((set, get) => ({
  runs: [],
  selectedRunId: null,

  loadRuns: async (projectDir: string) => {
    const api = window.electronAPI;
    if (!api) return;

    const indexPath = `${projectDir}/.runs/.index.json`;
    if (!(await api.fs.exists(indexPath))) return;

    try {
      const index = JSON.parse(await api.fs.readFile(indexPath)) as RunIndexEntry[];
      const runs: WorkflowRun[] = [];

      for (const entry of index.slice(0, 30)) {
        const runPath = `${projectDir}/.runs/${entry.id}/run.json`;
        if (!(await api.fs.exists(runPath))) continue;
        try {
          runs.push(JSON.parse(await api.fs.readFile(runPath)) as WorkflowRun);
        } catch { /* skip malformed */ }
      }

      set({ runs });
    } catch { /* index missing — ok */ }
  },

  startRun: async (
    workflow: AgentWorkflow,
    initialInput: string,
    projectDir: string,
  ): Promise<string> => {
    const runtime = new WorkflowRuntime(workflow, initialInput, projectDir, (run) => {
      get()._updateRun(run);
    });

    const run = runtime.getRun();
    activeRuntimes.set(run.id, runtime);

    set((s) => ({ runs: [run, ...s.runs], selectedRunId: run.id }));

    runtime.start().finally(() => {
      activeRuntimes.delete(run.id);
    });

    return run.id;
  },

  cancelRun: (runId: string) => {
    activeRuntimes.get(runId)?.cancel();
    activeRuntimes.delete(runId);
  },

  approveReview: (runId: string, agentId: string) => {
    activeRuntimes.get(runId)?.approveReview(agentId);
  },

  rejectReview: (runId: string, agentId: string) => {
    activeRuntimes.get(runId)?.rejectReview(agentId);
  },

  selectRun: (id) => set({ selectedRunId: id }),

  _updateRun: (run: WorkflowRun) => {
    set((s) => ({ runs: s.runs.map((r) => (r.id === run.id ? run : r)) }));
  },
}));
