import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, Trash2, Square } from 'lucide-react';
import { useChatStore } from '../../stores/chatStore';
import { ChatMessage, StreamingMessage } from './ChatMessage';

export function ChatPanel() {
  const messages = useChatStore((s) => s.messages);
  const isStreaming = useChatStore((s) => s.isStreaming);
  const panelOpen = useChatStore((s) => s.panelOpen);
  const currentStreamText = useChatStore((s) => s.currentStreamText);
  const streamStartTime = useChatStore((s) => s.streamStartTime);
  const streamingPhase = useChatStore((s) => s.streamingPhase);
  const currentToolUses = useChatStore((s) => s.currentToolUses);
  const closePanel = useChatStore((s) => s.closePanel);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const cancelStream = useChatStore((s) => s.cancelStream);
  const acceptToolUse = useChatStore((s) => s.acceptToolUse);
  const undoToolUse = useChatStore((s) => s.undoToolUse);
  const reapplyToolUse = useChatStore((s) => s.reapplyToolUse);
  const clearMessages = useChatStore((s) => s.clearMessages);
  const editorContext = useChatStore((s) => s.editorContext);

  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentStreamText]);

  // Focus textarea when panel opens
  useEffect(() => {
    if (panelOpen) {
      textareaRef.current?.focus();
    }
  }, [panelOpen]);

  const handleSend = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput('');
    sendMessage(trimmed);
  }, [input, isStreaming, sendMessage]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  if (!panelOpen) return null;

  return (
    <div className="absolute top-0 right-0 bottom-0 w-[420px] z-20 bg-gray-900 border-l border-gray-700 flex flex-col shadow-2xl">
      {/* Header */}
      <div className="h-12 border-b border-gray-700 flex items-center justify-between px-4 shrink-0">
        <span className="text-sm font-semibold text-gray-200">
          {editorContext === 'schema' ? 'AI Schema Editor' : 'AI Editor'}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={clearMessages}
            className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
            title="New chat"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={closePanel}
            className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3" style={{ minHeight: 0 }}>
        {messages.length === 0 && !isStreaming && (
          <div className="text-center text-gray-500 text-sm mt-8">
            {editorContext === 'schema' ? (
              <>
                <p>Ask questions about your schema or request changes.</p>
                <p className="mt-2 text-xs text-gray-600">
                  e.g. "Add a microservice node kind" or "Add fields for AWS resource metadata"
                </p>
              </>
            ) : (
              <>
                <p>Ask questions about your architecture or request changes.</p>
                <p className="mt-2 text-xs text-gray-600">
                  e.g. "Add a Redis cache service" or "What components connect to the API?"
                </p>
              </>
            )}
          </div>
        )}

        {messages.map((msg, idx) => {
          const isError = msg.role === 'assistant' &&
            (msg.content.startsWith('*Error:') || msg.content.includes('\n\n*Error:'));
          const prevUserMsg = isError
            ? messages.slice(0, idx).reverse().find((m) => m.role === 'user')
            : undefined;

          return (
            <ChatMessage
              key={msg.id}
              message={msg}
              onAcceptToolUse={(toolUseId) => acceptToolUse(msg.id, toolUseId)}
              onUndoToolUse={(toolUseId) => undoToolUse(msg.id, toolUseId)}
              onReapplyToolUse={(toolUseId) => reapplyToolUse(msg.id, toolUseId)}
              onRetry={prevUserMsg && !isStreaming ? () => sendMessage(prevUserMsg.content) : undefined}
            />
          );
        })}

        {isStreaming && (
          <StreamingMessage
            text={currentStreamText}
            phase={streamingPhase}
            startTime={streamStartTime}
            toolUseCount={currentToolUses.length}
          />
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-700 p-3 shrink-0">
        <div className="flex gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isStreaming ? 'Waiting for response...' : editorContext === 'schema' ? 'Describe a schema change...' : 'Ask or describe a change...'}
            disabled={isStreaming}
            rows={2}
            className="flex-1 bg-gray-800 text-gray-200 text-sm rounded-lg px-3 py-2 resize-none border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-500 disabled:opacity-50"
          />
          {isStreaming ? (
            <button
              onClick={cancelStream}
              className="self-end p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              title="Stop"
            >
              <Square className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className="self-end p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              title="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
