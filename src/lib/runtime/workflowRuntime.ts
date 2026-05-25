import type { AgentNode, AgentEdge, AgentWorkflow } from '../../types/agents';
import type { WorkflowRun, AgentRunState, RunIndexEntry } from '../../types/runs';

// Strip ANSI color/control codes from CLI output
// eslint-disable-next-line no-control-regex
const ANSI_RE = /\x1B\[[0-9;]*[A-Za-z]/g;
function stripAnsi(s: string): string {
  return s.replace(ANSI_RE, '');
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function newRunId(): string {
  return `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

type RuntimeCallback = (run: WorkflowRun) => void;

export class WorkflowRuntime {
  private run: WorkflowRun;
  private readonly workflow: AgentWorkflow;
  private readonly projectDir: string;
  private readonly runsDir: string;
  private readonly callback: RuntimeCallback;

  private cancelled = false;
  private activeShellId: string | null = null;
  private readonly reviewResolvers = new Map<string, (approved: boolean) => void>();

  // Throttle log callbacks — flush at most every 100ms
  private logFlushTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingLogFlush = false;

  constructor(
    workflow: AgentWorkflow,
    initialInput: string,
    projectDir: string,
    callback: RuntimeCallback,
  ) {
    this.workflow = workflow;
    this.projectDir = projectDir;
    this.runsDir = `${projectDir}/.runs`;
    this.callback = callback;

    this.run = {
      id: newRunId(),
      workflowId: workflow.id,
      workflowName: workflow.name,
      status: 'pending',
      startedAt: new Date().toISOString(),
      initialInput,
      agentRuns: {},
      agentOrder: [],
    };
  }

  getRun(): WorkflowRun {
    return this.run;
  }

  // ─── External controls ──────────────────────────────────────────────────────

  cancel(): void {
    this.cancelled = true;
    if (this.logFlushTimer) { clearTimeout(this.logFlushTimer); this.logFlushTimer = null; this.pendingLogFlush = false; }
    if (this.activeShellId && window.electronAPI) {
      window.electronAPI.shell.kill(this.activeShellId);
    }
    for (const resolve of this.reviewResolvers.values()) resolve(false);
    this.reviewResolvers.clear();
    this.commitState({ status: 'cancelled', completedAt: new Date().toISOString() });
  }

  approveReview(agentId: string): void {
    this.reviewResolvers.get(agentId)?.(true);
    this.reviewResolvers.delete(agentId);
  }

  rejectReview(agentId: string): void {
    this.reviewResolvers.get(agentId)?.(false);
    this.reviewResolvers.delete(agentId);
  }

  // ─── Execution entry point ───────────────────────────────────────────────────

  async start(): Promise<void> {
    await this.ensureRunsDir();
    this.commitState({ status: 'running' });

    try {
      const startNode = this.workflow.agents.find((a) => a.kind === 'start');
      if (!startNode) {
        throw new Error('Workflow has no start node. Add a start node to begin.');
      }

      let currentNodeId = startNode.id;
      let currentOutput = this.run.initialInput;
      let lastSuccess = true;

      while (!this.cancelled) {
        const outEdges = this.workflow.edges.filter((e) => e.from === currentNodeId);
        const matchingEdge = outEdges.find((e) =>
          this.evaluateEdge(e, currentOutput, lastSuccess),
        );

        if (!matchingEdge) break; // no matching outgoing edge — done

        const nextNode = this.workflow.agents.find((a) => a.id === matchingEdge.to);
        if (!nextNode) break;

        // Reached end node — success
        if (nextNode.kind === 'end') break;

        this.commitState({ currentAgentId: nextNode.id });

        // Build this agent's input
        const agentInput = this.buildInput(currentOutput, matchingEdge, nextNode);

        // Human review — before
        if (nextNode.humanReview === 'before' || nextNode.humanReview === 'both') {
          this.patchAgentRun(nextNode, { status: 'waiting_review', input: agentInput });
          this.commitState({ status: 'waiting_review' });
          const approved = await this.awaitReview(nextNode.id);
          if (!approved || this.cancelled) {
            this.commitState({ status: 'cancelled', completedAt: new Date().toISOString() });
            return;
          }
          this.commitState({ status: 'running' });
        }

        // Execute with retry loop
        const maxRetries =
          nextNode.onError === 'retry' ? (nextNode.retryPolicy?.maxRetries ?? 3) : 0;
        let agentOutput = '';
        let agentSuccess = false;
        let retryCount = 0;

        while (!this.cancelled) {
          if (retryCount > 0) {
            this.patchAgentRun(nextNode, { status: 'retrying', retryCount });
            if (nextNode.retryPolicy?.delayMs) await sleep(nextNode.retryPolicy.delayMs);
          }

          this.patchAgentRun(nextNode, {
            status: 'running',
            startedAt: new Date().toISOString(),
            input: agentInput,
            retryCount,
            log: retryCount === 0 ? [] : this.run.agentRuns[nextNode.id]?.log ?? [],
          });
          this.appendLog(nextNode.id, `▶ Starting: ${nextNode.name}`);

          try {
            agentOutput = await this.runAgent(nextNode, agentInput);
            agentSuccess = true;
            this.patchAgentRun(nextNode, {
              status: 'completed',
              output: agentOutput,
              completedAt: new Date().toISOString(),
            });
            this.appendLog(nextNode.id, '✓ Completed');
            break;
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            this.appendLog(nextNode.id, `✗ Error: ${msg}`);

            if (retryCount < maxRetries) {
              retryCount++;
              continue;
            }

            // Out of retries — apply onError policy
            if (nextNode.onError === 'skip') {
              this.patchAgentRun(nextNode, { status: 'skipped', error: msg });
              this.appendLog(nextNode.id, '↷ Skipped');
              agentSuccess = false;
              agentOutput = '';
              break;
            } else if (nextNode.onError === 'route') {
              // Let edge evaluation route to on_failure edge
              this.patchAgentRun(nextNode, { status: 'failed', error: msg });
              agentSuccess = false;
              break;
            } else {
              // 'stop' (default)
              this.patchAgentRun(nextNode, {
                status: 'failed',
                error: msg,
                completedAt: new Date().toISOString(),
              });
              this.commitState({ status: 'failed', error: msg, completedAt: new Date().toISOString() });
              return;
            }
          }
        }

        if (this.cancelled) break;

        // Human review — after
        if (nextNode.humanReview === 'after' || nextNode.humanReview === 'both') {
          this.patchAgentRun(nextNode, { status: 'waiting_review' });
          this.commitState({ status: 'waiting_review' });
          const approved = await this.awaitReview(nextNode.id);
          if (!approved || this.cancelled) {
            this.commitState({ status: 'cancelled', completedAt: new Date().toISOString() });
            return;
          }
          this.commitState({ status: 'running' });
        }

        currentOutput = agentOutput;
        lastSuccess = agentSuccess;
        currentNodeId = nextNode.id;
      }

      if (!this.cancelled) {
        this.commitState({
          status: 'completed',
          completedAt: new Date().toISOString(),
          currentAgentId: undefined,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.commitState({ status: 'failed', error: msg, completedAt: new Date().toISOString() });
    }

    await this.persistRun();
  }

  // ─── Agent execution ─────────────────────────────────────────────────────────

  private async runAgent(agent: AgentNode, input: string): Promise<string> {
    if (!window.electronAPI) throw new Error('Not running in Electron');
    const api = window.electronAPI;

    const shellId = `${this.run.id}-${agent.id.replace(/\./g, '-')}-${Date.now()}`;
    this.activeShellId = shellId;

    // Write prompt to a file — avoids shell quoting issues with long/special content
    const promptPath = `${this.runsDir}/${this.run.id}/prompt-${agent.id.replace(/\./g, '-')}.txt`;
    await api.fs.writeFile(promptPath, input);

    // Build the claude command. With shell: true in the main process, this runs as:
    // /bin/sh -c "claude --print [flags] < '/path/to/prompt.txt'"
    const flags: string[] = ['--print'];
    if (agent.model) flags.push(`--model '${agent.model}'`);

    const shellCmd = `claude ${flags.join(' ')} < '${promptPath}'`;

    await api.shell.execute({
      command: shellCmd,
      args: [],
      cwd: this.projectDir,
      id: shellId,
    });

    return new Promise<string>((resolve, reject) => {
      let stdout = '';
      let stderr = '';

      // Optional timeout
      let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
      if (agent.timeout) {
        timeoutHandle = setTimeout(() => {
          api.shell.kill(shellId);
          reject(new Error(`Agent timed out after ${agent.timeout}s`));
        }, agent.timeout * 1000);
      }

      const clearTO = () => {
        if (timeoutHandle) { clearTimeout(timeoutHandle); timeoutHandle = null; }
      };

      const unsubOut = api.shell.onStdout(shellId, (data) => {
        const clean = stripAnsi(data);
        stdout += clean;
        // Feed each line to the run log
        for (const line of clean.split('\n')) {
          if (line.trim()) this.appendLog(agent.id, line);
        }
      });

      const unsubErr = api.shell.onStderr(shellId, (data) => {
        const clean = stripAnsi(data);
        stderr += clean;
        for (const line of clean.split('\n')) {
          if (line.trim()) this.appendLog(agent.id, `stderr: ${line}`);
        }
      });

      const unsubExit = api.shell.onExit(shellId, (code) => {
        clearTO();
        unsubOut(); unsubErr(); unsubExit();
        this.activeShellId = null;

        if (code === 0) {
          resolve(stdout.trim());
        } else if (code === 127) {
          reject(new Error('`claude` not found. Install Claude Code and ensure it is in your PATH.'));
        } else {
          reject(new Error(stderr.trim() || `claude exited with code ${code}`));
        }
      });
    });
  }

  // ─── Prompt building ─────────────────────────────────────────────────────────

  private buildInput(previousOutput: string, edge: AgentEdge, agent: AgentNode): string {
    const parts: string[] = [];

    if (agent.systemPrompt || agent.description || agent.role) {
      parts.push('## Agent Context');
      if (agent.role) parts.push(`Role: ${agent.role}`);
      if (agent.description) parts.push(`Description: ${agent.description}`);
      if (agent.systemPrompt) parts.push(`\nInstructions:\n${agent.systemPrompt}`);
      parts.push('');
    }

    if (agent.inputDescription) {
      parts.push(`## Expected Input\n${agent.inputDescription}\n`);
    }
    if (agent.outputDescription) {
      parts.push(`## Expected Output\n${agent.outputDescription}\n`);
    }

    if (edge.handoffPrompt) {
      parts.push(`## Instructions\n${edge.handoffPrompt}\n`);
    }

    if (previousOutput) {
      const label = edge.passContext === 'output_only' ? 'Output from previous step' : 'Input';
      parts.push(`## ${label}\n${previousOutput}`);
    }

    return parts.join('\n').trim();
  }

  // ─── Edge evaluation ─────────────────────────────────────────────────────────

  private evaluateEdge(edge: AgentEdge, output: string, lastSuccess: boolean): boolean {
    const trigger = edge.trigger ?? (edge.condition as AgentEdge['trigger']) ?? 'always';
    switch (trigger) {
      case 'always':    return true;
      case 'on_success': return lastSuccess;
      case 'on_failure': return !lastSuccess;
      case 'on_condition': {
        if (!edge.conditionExpr) return true;
        // Simple substring match for now — future: proper expression eval
        return output.toLowerCase().includes(edge.conditionExpr.toLowerCase());
      }
      default: return true;
    }
  }

  // ─── Human review ────────────────────────────────────────────────────────────

  private awaitReview(agentId: string): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this.reviewResolvers.set(agentId, resolve);
    });
  }

  // ─── State management ────────────────────────────────────────────────────────

  private commitState(update: Partial<WorkflowRun>): void {
    this.run = { ...this.run, ...update };
    this.callback(this.run);
    this.persistRun().catch(() => {});
  }

  private patchAgentRun(agent: AgentNode, update: Partial<AgentRunState>): void {
    const existing: AgentRunState = this.run.agentRuns[agent.id] ?? {
      agentId: agent.id,
      agentName: agent.name,
      status: 'pending',
      log: [],
      retryCount: 0,
    };
    const agentRuns = { ...this.run.agentRuns, [agent.id]: { ...existing, ...update } };
    const agentOrder = this.run.agentOrder.includes(agent.id)
      ? this.run.agentOrder
      : [...this.run.agentOrder, agent.id];
    this.run = { ...this.run, agentRuns, agentOrder };
    this.callback(this.run);
  }

  private appendLog(agentId: string, line: string): void {
    if (!line.trim()) return;
    const existing = this.run.agentRuns[agentId];
    if (!existing) return;
    const log = [...existing.log, line];
    this.run = {
      ...this.run,
      agentRuns: { ...this.run.agentRuns, [agentId]: { ...existing, log } },
    };
    // Throttle: schedule a flush but don't call callback for every line
    if (!this.pendingLogFlush) {
      this.pendingLogFlush = true;
      this.logFlushTimer = setTimeout(() => {
        this.pendingLogFlush = false;
        this.logFlushTimer = null;
        this.callback(this.run);
      }, 80);
    }
  }

  // ─── Persistence ─────────────────────────────────────────────────────────────

  private async ensureRunsDir(): Promise<void> {
    const api = window.electronAPI;
    if (!api) return;
    await api.fs.mkdir(this.runsDir);
    await api.fs.mkdir(`${this.runsDir}/${this.run.id}`);
  }

  private async persistRun(): Promise<void> {
    const api = window.electronAPI;
    if (!api) return;
    try {
      await api.fs.writeFile(
        `${this.runsDir}/${this.run.id}/run.json`,
        JSON.stringify(this.run, null, 2),
      );
      await this.updateRunIndex();
    } catch {
      // Non-fatal — UI still reflects in-memory state
    }
  }

  private async updateRunIndex(): Promise<void> {
    const api = window.electronAPI;
    if (!api) return;
    const indexPath = `${this.runsDir}/.index.json`;
    let index: RunIndexEntry[] = [];
    if (await api.fs.exists(indexPath)) {
      try { index = JSON.parse(await api.fs.readFile(indexPath)); } catch { /* ok */ }
    }
    const entry: RunIndexEntry = {
      id: this.run.id,
      workflowId: this.run.workflowId,
      workflowName: this.run.workflowName,
      status: this.run.status,
      startedAt: this.run.startedAt,
      completedAt: this.run.completedAt,
    };
    const idx = index.findIndex((e) => e.id === this.run.id);
    if (idx >= 0) index[idx] = entry; else index.unshift(entry);
    await api.fs.writeFile(indexPath, JSON.stringify(index, null, 2));
  }
}
