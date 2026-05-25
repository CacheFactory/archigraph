import { useState, useEffect } from 'react';
import { Check, Undo2, Redo2, AlertCircle, Loader2, Wrench, RotateCcw, Eye } from 'lucide-react';
import type { ChatMessage as ChatMessageType, ChatToolUse, StreamingPhase } from '../../stores/chatStore';
import { ChangePreviewDialog } from './ChangePreviewDialog';

interface ChatMessageProps {
  message: ChatMessageType;
  onAcceptToolUse: (toolUseId: string) => void;
  onUndoToolUse: (toolUseId: string) => void;
  onReapplyToolUse: (toolUseId: string) => void;
  onRetry?: () => void;
}

function ToolUseCard({
  tool,
  onAccept,
  onUndo,
  onReapply,
}: {
  tool: ChatToolUse;
  onAccept: () => void;
  onUndo: () => void;
  onReapply: () => void;
}) {
  const [showPreview, setShowPreview] = useState(false);

  const statusColors: Record<ChatToolUse['status'], string> = {
    pending: 'border-yellow-600 bg-yellow-950/30',
    applied: 'border-blue-600 bg-blue-950/30',
    accepted: 'border-green-600 bg-green-950/30',
    undone: 'border-gray-600 bg-gray-950/30',
    error: 'border-red-600 bg-red-950/30',
  };

  const hasPreview = !!(tool.previousYaml && tool.appliedYaml);

  return (
    <>
      <div className={`mt-2 border rounded-lg p-3 ${statusColors[tool.status]}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="text-xs text-gray-400 font-mono">{tool.name}</div>
            <div className="text-sm text-gray-200 mt-0.5">{tool.summary}</div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {hasPreview && (
              <button
                onClick={() => setShowPreview(true)}
                className="px-2 py-1 text-xs text-gray-400 hover:text-gray-200 rounded hover:bg-gray-700/50 transition-colors flex items-center gap-1"
              >
                <Eye className="w-3 h-3" /> Diff
              </button>
            )}

            {tool.status === 'applied' && (
              <>
                <button
                  onClick={onAccept}
                  className="px-2.5 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors flex items-center gap-1"
                >
                  <Check className="w-3 h-3" /> Accept
                </button>
                <button
                  onClick={onUndo}
                  className="px-2.5 py-1 text-xs bg-amber-600 text-white rounded hover:bg-amber-700 transition-colors flex items-center gap-1"
                >
                  <Undo2 className="w-3 h-3" /> Undo
                </button>
              </>
            )}

            {tool.status === 'accepted' && (
              <>
                <span className="text-xs px-2 py-0.5 rounded bg-green-800 text-green-200">
                  Accepted
                </span>
                <button
                  onClick={onUndo}
                  className="px-2.5 py-1 text-xs bg-amber-600 text-white rounded hover:bg-amber-700 transition-colors flex items-center gap-1"
                >
                  <Undo2 className="w-3 h-3" /> Undo
                </button>
              </>
            )}

            {tool.status === 'undone' && (
              <>
                <button
                  onClick={onAccept}
                  className="px-2.5 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors flex items-center gap-1"
                >
                  <Check className="w-3 h-3" /> Accept
                </button>
                <button
                  onClick={onReapply}
                  className="px-2.5 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors flex items-center gap-1"
                >
                  <Redo2 className="w-3 h-3" /> Redo
                </button>
              </>
            )}

            {tool.status === 'error' && (
              <span className="text-xs px-2 py-0.5 rounded bg-red-800 text-red-200">
                Error
              </span>
            )}
          </div>
        </div>

        {tool.status === 'applied' && (
          <div className="mt-1.5 text-xs text-blue-300">
            Changes applied — review and accept or undo.
          </div>
        )}

        {tool.status === 'undone' && (
          <div className="mt-1.5 text-xs text-gray-400">
            Changes reverted — accept to keep current state or redo to re-apply.
          </div>
        )}

        {tool.errors && tool.errors.length > 0 && (
          <div className="mt-2 text-xs text-red-400 space-y-0.5">
            {tool.errors.map((err, i) => (
              <div key={i} className="flex items-start gap-1">
                <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                <span>{err}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {showPreview && (
        <ChangePreviewDialog tool={tool} onClose={() => setShowPreview(false)} />
      )}
    </>
  );
}

export function ChatMessage({ message, onAcceptToolUse, onUndoToolUse, onReapplyToolUse, onRetry }: ChatMessageProps) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-3">
        <div className="max-w-[85%] bg-blue-600 text-white rounded-2xl rounded-br-md px-3.5 py-2 text-sm whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  const isError = message.content.startsWith('*Error:') || message.content.includes('\n\n*Error:');

  return (
    <div className="flex justify-start mb-3">
      <div className="max-w-[90%]">
        {message.content && (
          isError ? (
            <div className="bg-red-950/50 border border-red-800 text-red-200 rounded-2xl rounded-bl-md px-3.5 py-2 text-sm">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                <div className="whitespace-pre-wrap">{message.content.replace(/^\*Error:\s*/, '').replace(/\*$/, '').replace(/\n\n\*Error:\s*/, '\n\n').replace(/\*$/, '')}</div>
              </div>
              {onRetry && (
                <button
                  onClick={onRetry}
                  className="mt-2 px-3 py-1 text-xs bg-red-800 text-red-100 rounded hover:bg-red-700 transition-colors flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3 h-3" /> Retry
                </button>
              )}
            </div>
          ) : (
            <div className="bg-gray-800 text-gray-200 rounded-2xl rounded-bl-md px-3.5 py-2 text-sm whitespace-pre-wrap">
              {message.content}
            </div>
          )
        )}
        {message.toolUses?.map((tool) => (
          <ToolUseCard
            key={tool.id}
            tool={tool}
            onAccept={() => onAcceptToolUse(tool.id)}
            onUndo={() => onUndoToolUse(tool.id)}
            onReapply={() => onReapplyToolUse(tool.id)}
          />
        ))}
      </div>
    </div>
  );
}

function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return `${minutes}m ${remaining.toString().padStart(2, '0')}s`;
}

const tips = [
  'Think end-to-end: who uses it, what they see, what APIs fire, what stores data.',
  'Every node needs edges. A node with no connections is a dead end.',
  'Edges carry detail: protocol, auth mechanism, data classification.',
  'Layers organize abstraction: product, logical, runtime, data, code.',
  'Good archigraphs are implementation blueprints, not just box-and-arrow diagrams.',
  'Describe the actor first, then trace the path all the way to the data store.',
  'Use x.* fields to capture the specifics: language, framework, engine, tables.',
  'Interfaces define the contract: method, path, request/response bodies.',
  'Boundaries group what lives together: VPCs, trust zones, namespaces.',
  'The more detail you give, the better AI can implement each component.',
  'Try: "Describe a user registration flow with email verification."',
  'Try: "Add a caching layer between the API and database."',
  'Try: "What components handle authentication?"',
  'Services should specify their language, framework, and error handling.',
  'Datastores need engine, tables, and data classification at minimum.',
  'Connection rules define which node kinds can connect via each edge kind.',
  'An archigraph detailed enough to generate code from is a good archigraph.',
];

interface StreamingMessageProps {
  text: string;
  phase: StreamingPhase | null;
  startTime: number | null;
  toolUseCount: number;
}

export function StreamingMessage({ text, phase, startTime, toolUseCount }: StreamingMessageProps) {
  const [elapsed, setElapsed] = useState(0);
  const [tipIndex, setTipIndex] = useState(() => Math.floor(Math.random() * tips.length));

  useEffect(() => {
    if (!startTime) return;
    setElapsed(Date.now() - startTime);
    const timer = setInterval(() => {
      setElapsed(Date.now() - startTime);
    }, 1000);
    return () => clearInterval(timer);
  }, [startTime]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((i) => (i + 1) % tips.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  const currentPhase = phase || 'connecting';

  return (
    <div className="flex justify-start mb-3">
      <div className="max-w-[90%] w-full">
        {/* Status bar */}
        <div className="bg-gray-800/60 border border-gray-700 rounded-xl px-3.5 py-2.5 mb-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm">
              {currentPhase === 'applying' ? (
                <Wrench className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Loader2 className="w-3.5 h-3.5 text-blue-400 animate-spin" />
              )}
              <span className="text-gray-300 font-medium">
                {currentPhase === 'applying' ? 'Applying changes' : 'Thinking'}
              </span>
              {toolUseCount > 0 && currentPhase === 'applying' && (
                <span className="text-xs text-amber-400/80">
                  ({toolUseCount} {toolUseCount === 1 ? 'change' : 'changes'})
                </span>
              )}
            </div>
            {startTime && (
              <span className="text-xs text-gray-500 tabular-nums">{formatElapsed(elapsed)}</span>
            )}
          </div>

          {/* Rotating tips */}
          {currentPhase !== 'applying' && (
            <div className="text-xs text-gray-500 mt-2">
              {tips[tipIndex]}
            </div>
          )}
        </div>

        {/* Streaming text content */}
        {text && (
          <div className="bg-gray-800 text-gray-200 rounded-2xl rounded-bl-md px-3.5 py-2 text-sm whitespace-pre-wrap">
            {text}
            <span className="inline-block w-1.5 h-4 bg-blue-400 ml-0.5 animate-pulse align-text-bottom" />
          </div>
        )}
      </div>
    </div>
  );
}
