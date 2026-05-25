import { create } from 'zustand';

const MAX_OUTPUT_LINES = 10_000;

export interface SessionOutputLine {
  type: 'stdout' | 'stderr' | 'stdin' | 'system';
  text: string;
  timestamp: number;
}

export interface ClaudeSession {
  id: string;
  nodeId: string;
  nodeName: string;
  workspacePath: string;
  status: 'starting' | 'running' | 'exited';
  output: SessionOutputLine[];
  exitCode: number | null;
  createdAt: number;
}

interface SessionState {
  sessions: Map<string, ClaudeSession>;
  activeSessionId: string | null;
  panelVisible: boolean;
  panelHeight: number;

  createSession: (session: Omit<ClaudeSession, 'output' | 'exitCode' | 'createdAt'>) => void;
  appendOutput: (sessionId: string, line: SessionOutputLine) => void;
  setSessionStatus: (sessionId: string, status: ClaudeSession['status'], exitCode?: number | null) => void;
  removeSession: (sessionId: string) => void;
  setActiveSession: (sessionId: string | null) => void;
  togglePanel: () => void;
  showPanel: () => void;
  setPanelHeight: (height: number) => void;
  getSessionForNode: (nodeId: string) => ClaudeSession | undefined;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  sessions: new Map(),
  activeSessionId: null,
  panelVisible: false,
  panelHeight: 300,

  createSession: (session) => {
    set((state) => {
      const sessions = new Map(state.sessions);
      sessions.set(session.id, {
        ...session,
        output: [],
        exitCode: null,
        createdAt: Date.now(),
      });
      return { sessions, activeSessionId: session.id, panelVisible: true };
    });
  },

  appendOutput: (sessionId, line) => {
    set((state) => {
      const sessions = new Map(state.sessions);
      const session = sessions.get(sessionId);
      if (!session) return state;

      let output = [...session.output, line];
      if (output.length > MAX_OUTPUT_LINES) {
        output = output.slice(output.length - MAX_OUTPUT_LINES);
      }

      sessions.set(sessionId, { ...session, output });
      return { sessions };
    });
  },

  setSessionStatus: (sessionId, status, exitCode) => {
    set((state) => {
      const sessions = new Map(state.sessions);
      const session = sessions.get(sessionId);
      if (!session) return state;

      sessions.set(sessionId, {
        ...session,
        status,
        exitCode: exitCode ?? session.exitCode,
      });
      return { sessions };
    });
  },

  removeSession: (sessionId) => {
    set((state) => {
      const sessions = new Map(state.sessions);
      sessions.delete(sessionId);

      let activeSessionId = state.activeSessionId;
      if (activeSessionId === sessionId) {
        const remaining = Array.from(sessions.keys());
        activeSessionId = remaining.length > 0 ? remaining[remaining.length - 1] : null;
      }

      const panelVisible = sessions.size > 0 ? state.panelVisible : false;
      return { sessions, activeSessionId, panelVisible };
    });
  },

  setActiveSession: (sessionId) => {
    set({ activeSessionId: sessionId });
  },

  togglePanel: () => {
    set((state) => ({ panelVisible: !state.panelVisible }));
  },

  showPanel: () => {
    set({ panelVisible: true });
  },

  setPanelHeight: (height) => {
    set({ panelHeight: height });
  },

  getSessionForNode: (nodeId) => {
    const sessions = get().sessions;
    for (const session of sessions.values()) {
      if (session.nodeId === nodeId && session.status !== 'exited') {
        return session;
      }
    }
    return undefined;
  },
}));
