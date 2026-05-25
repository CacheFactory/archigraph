import { useSessionStore } from '../../stores/sessionStore';

const cleanupFns = new Map<string, () => void>();

/**
 * Launch a new Claude Code CLI session for a code node using a PTY.
 * Display is handled by XTerminal (xterm.js), which listens to PTY data directly.
 */
export function launchClaudeSession(
  nodeId: string,
  nodeName: string,
  workspacePath: string,
  initialPrompt: string
): string | null {
  const api = window.electronAPI;
  if (!api) return null;

  const sessionId = `claude-${nodeId}-${Date.now()}`;
  const store = useSessionStore.getState();

  store.createSession({
    id: sessionId,
    nodeId,
    nodeName,
    workspacePath,
    status: 'starting',
  });

  // Listen for exit to update session status
  const removeExit = api.pty.onExit(sessionId, (code) => {
    useSessionStore.getState().setSessionStatus(sessionId, 'exited', code);
    const cleanup = cleanupFns.get(sessionId);
    if (cleanup) {
      cleanup();
      cleanupFns.delete(sessionId);
    }
  });

  cleanupFns.set(sessionId, () => {
    removeExit();
  });

  // Spawn the claude CLI interactively in a PTY
  api.pty.spawn({
    command: 'claude',
    args: [],
    cwd: workspacePath,
    id: sessionId,
    cols: 120,
    rows: 30,
  }).then(() => {
    useSessionStore.getState().setSessionStatus(sessionId, 'running');

    // Wait for claude to start up, then send the initial prompt
    setTimeout(() => {
      api.pty.write({ id: sessionId, data: initialPrompt + '\r' });
    }, 2000);
  }).catch(() => {
    useSessionStore.getState().setSessionStatus(sessionId, 'exited', 1);
  });

  return sessionId;
}

/**
 * Kill a running Claude Code session.
 */
export function killSession(sessionId: string): void {
  const api = window.electronAPI;
  if (!api) return;

  api.pty.kill(sessionId);

  const cleanup = cleanupFns.get(sessionId);
  if (cleanup) {
    cleanup();
    cleanupFns.delete(sessionId);
  }
}
