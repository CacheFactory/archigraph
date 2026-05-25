export interface RetryPolicy {
  maxRetries: number;
  delayMs?: number;
}

export interface AgentNode {
  id: string;
  name: string;
  kind?: 'agent' | 'start' | 'end';  // default: 'agent'
  role?: string;           // e.g. "engineer", "qa", "product"
  description?: string;
  model?: string;          // e.g. "claude-sonnet-4-6"
  systemPrompt?: string;
  tools?: string[];
  maxTokens?: number;
  // I/O contracts
  inputDescription?: string;   // what this agent expects to receive
  outputDescription?: string;  // what this agent produces
  // Execution
  temperature?: number;        // 0.0–1.0
  timeout?: number;            // max execution time in seconds
  onError?: 'stop' | 'retry' | 'skip' | 'route';
  retryPolicy?: RetryPolicy;   // used when onError = 'retry'
  // Human-in-the-loop
  humanReview?: 'none' | 'before' | 'after' | 'both';
}

export interface AgentEdge {
  from: string;            // AgentNode id
  to: string;              // AgentNode id
  /** @deprecated use trigger + conditionExpr */
  condition?: string;
  label?: string;
  description?: string;
  // Routing
  trigger?: 'always' | 'on_success' | 'on_failure' | 'on_condition';
  conditionExpr?: string;  // evaluated when trigger = 'on_condition'
  // Context forwarding
  passContext?: 'full' | 'summary' | 'output_only';
  handoffPrompt?: string;  // instruction prepended to the next agent's context
}

export interface AgentWorkflow {
  version: string;         // "0.1"
  id: string;
  name: string;
  description?: string;
  agents: AgentNode[];
  edges: AgentEdge[];
}
