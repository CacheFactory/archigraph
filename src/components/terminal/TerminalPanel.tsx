import { useCallback, useRef, useEffect } from 'react';
import { X, ChevronDown, ChevronUp } from 'lucide-react';
import { useSessionStore } from '../../stores/sessionStore';
import { killSession } from '../../lib/claude/sessionManager';
import { XTerminal } from './XTerminal';

const MIN_HEIGHT = 120;
const MAX_HEIGHT_VH = 0.8;

export function TerminalPanel() {
  const sessions = useSessionStore((s) => s.sessions);
  const activeSessionId = useSessionStore((s) => s.activeSessionId);
  const panelVisible = useSessionStore((s) => s.panelVisible);
  const panelHeight = useSessionStore((s) => s.panelHeight);
  const setActiveSession = useSessionStore((s) => s.setActiveSession);
  const togglePanel = useSessionStore((s) => s.togglePanel);
  const setPanelHeight = useSessionStore((s) => s.setPanelHeight);
  const removeSession = useSessionStore((s) => s.removeSession);

  const dragRef = useRef<{ startY: number; startHeight: number } | null>(null);

  const activeSession = activeSessionId ? sessions.get(activeSessionId) : undefined;

  // Resize handlers
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      dragRef.current = { startY: e.clientY, startHeight: panelHeight };

      const handleMouseMove = (me: MouseEvent) => {
        if (!dragRef.current) return;
        const delta = dragRef.current.startY - me.clientY;
        const maxH = window.innerHeight * MAX_HEIGHT_VH;
        const newHeight = Math.min(maxH, Math.max(MIN_HEIGHT, dragRef.current.startHeight + delta));
        setPanelHeight(newHeight);
      };

      const handleMouseUp = () => {
        dragRef.current = null;
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    },
    [panelHeight, setPanelHeight]
  );

  // Clean up drag on unmount
  useEffect(() => {
    return () => {
      dragRef.current = null;
    };
  }, []);

  const handleClose = useCallback(
    (sessionId: string) => {
      const session = sessions.get(sessionId);
      if (session && session.status !== 'exited') {
        killSession(sessionId);
      }
      removeSession(sessionId);
    },
    [sessions, removeSession]
  );

  if (sessions.size === 0) return null;

  const sessionList = Array.from(sessions.values());

  const statusDot = (status: string) => {
    switch (status) {
      case 'starting':
        return 'bg-yellow-400';
      case 'running':
        return 'bg-emerald-400';
      case 'exited':
        return 'bg-gray-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div
      className="flex flex-col border-t border-gray-800 bg-gray-900"
      style={{ height: panelVisible ? panelHeight : 'auto' }}
    >
      {/* Resize handle */}
      {panelVisible && (
        <div
          onMouseDown={handleMouseDown}
          className="h-1 cursor-ns-resize hover:bg-blue-500/50 transition-colors shrink-0"
        />
      )}

      {/* Tab bar */}
      <div className="flex items-center bg-gray-900 border-b border-gray-800 shrink-0">
        <div className="flex-1 flex items-center overflow-x-auto gap-0.5 px-1">
          {sessionList.map((session) => (
            <button
              key={session.id}
              onClick={() => {
                setActiveSession(session.id);
                if (!panelVisible) togglePanel();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono shrink-0 rounded-t transition-colors ${
                session.id === activeSessionId
                  ? 'bg-gray-950 text-gray-200'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusDot(session.status)}`} />
              <span className="truncate max-w-[150px]">{session.nodeName}</span>
              <span
                role="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleClose(session.id);
                }}
                className="ml-1 p-0.5 rounded hover:bg-gray-700 text-gray-500 hover:text-gray-300"
              >
                <X className="w-3 h-3" />
              </span>
            </button>
          ))}
        </div>

        <button
          onClick={togglePanel}
          className="p-1.5 text-gray-500 hover:text-gray-300 hover:bg-gray-800 rounded mr-1"
          title={panelVisible ? 'Collapse' : 'Expand'}
        >
          {panelVisible ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {/* Terminal content */}
      {panelVisible && activeSession && (
        <div className="flex-1 overflow-hidden">
          <XTerminal sessionId={activeSession.id} />
        </div>
      )}
    </div>
  );
}
