import { useEffect, useRef, useState, useCallback } from 'react';
import type { SessionOutputLine } from '../../stores/sessionStore';

// Strip ANSI escape codes
const ANSI_RE = /\x1b\[[0-9;]*[a-zA-Z]|\x1b\].*?\x07/g;
function stripAnsi(text: string): string {
  return text.replace(ANSI_RE, '');
}

const lineColors: Record<SessionOutputLine['type'], string> = {
  stdout: 'text-gray-200',
  stderr: 'text-red-400',
  stdin: 'text-blue-400',
  system: 'text-yellow-400 italic',
};

interface TerminalOutputProps {
  lines: SessionOutputLine[];
}

export function TerminalOutput({ lines }: TerminalOutputProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    setAutoScroll(isAtBottom);
  }, []);

  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [lines, autoScroll]);

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto p-2 font-mono text-xs leading-relaxed bg-gray-950"
    >
      {lines.map((line, i) => (
        <div key={i} className={lineColors[line.type]}>
          {line.type === 'stdin' && <span className="text-blue-500 mr-1">&gt;</span>}
          {stripAnsi(line.text)}
        </div>
      ))}
    </div>
  );
}
