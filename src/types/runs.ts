export type RunStatus =
  | 'pending'
  | 'running'
  | 'waiting_review'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type AgentRunStatus =
  | 'pending'
  | 'running'
  | 'waiting_review'
  | 'completed'
  | 'failed'
  | 'skipped'
  | 'retrying';

export interface AgentRunState {
  agentId: string;
  agentName: string;
  status: AgentRunStatus;
  startedAt?: string;
  completedAt?: string;
  input?: string;
  output?: string;
  error?: string;
  log: string[];
  retryCount: number;
}

export interface WorkflowRun {
  id: string;
  workflowId: string;
  workflowName: string;
  status: RunStatus;
  startedAt: string;
  completedAt?: string;
  initialInput: string;
  agentRuns: Record<string, AgentRunState>;
  agentOrder: string[];      // execution order of agent ids
  currentAgentId?: string;
  error?: string;
}

export interface RunIndexEntry {
  id: string;
  workflowId: string;
  workflowName: string;
  status: RunStatus;
  startedAt: string;
  completedAt?: string;
}
