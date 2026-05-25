import { FileText, Home, Settings2, Check, ChevronRight, Sparkles, Search, X, Hammer, Bot } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDocumentStore, useChatStore, useSelectionStore } from '../../stores';
import { useState, useEffect, useRef } from 'react';

export interface NavLevel {
  nodeId: string;
  nodeName: string;
}

interface TopBarProps {
  onBuild?: () => void;
  schemaId?: string;
  navStack?: NavLevel[];
  onNavigateBack?: (depth: number) => void;
  onOpenSchemaEditor?: () => void;
  onOpenAgents?: () => void;
}

export function TopBar({
  onBuild,
  schemaId,
  navStack = [],
  onNavigateBack,
  onOpenSchemaEditor,
  onOpenAgents,
}: TopBarProps) {
  const navigate = useNavigate();
  const archigraphDoc = useDocumentStore((state) => state.document);
  const isDirty = useDocumentStore((state) => state.isDirty);

  // Show a brief "saved" indicator after dirty goes from true to false
  const [showSaved, setShowSaved] = useState(false);
  const [wasDirty, setWasDirty] = useState(false);

  useEffect(() => {
    if (isDirty) {
      setWasDirty(true);
    } else if (wasDirty) {
      setShowSaved(true);
      setWasDirty(false);
      const t = setTimeout(() => setShowSaved(false), 2000);
      return () => clearTimeout(t);
    }
  }, [isDirty, wasDirty]);

  const systemName = useDocumentStore((state) => state.document?.meta?.system);
  const searchQuery = useSelectionStore((state) => state.searchQuery);
  const setSearchQuery = useSelectionStore((state) => state.setSearchQuery);
  const searchInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-4">
      {/* Left: Logo and document info */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <FileText className="w-6 h-6 text-blue-500" />
          <span className="text-lg font-semibold text-gray-100">ArchiGraph</span>
        </div>
        {systemName && navStack.length === 0 && (
          <>
            <span className="text-gray-600">|</span>
            <span className="text-gray-300">{systemName}</span>
          </>
        )}
        {navStack.length > 0 && (
          <>
            <span className="text-gray-600">|</span>
            <button
              onClick={() => onNavigateBack?.(0)}
              className="text-blue-400 hover:text-blue-300 hover:underline text-sm transition-colors"
            >
              {systemName || 'Root'}
            </button>
            {navStack.map((level, i) => (
              <span key={level.nodeId} className="flex items-center gap-1">
                <ChevronRight className="w-3 h-3 text-gray-600" />
                {i < navStack.length - 1 ? (
                  <button
                    onClick={() => onNavigateBack?.(i + 1)}
                    className="text-blue-400 hover:text-blue-300 hover:underline text-sm transition-colors"
                  >
                    {level.nodeName}
                  </button>
                ) : (
                  <span className="text-gray-300 text-sm">{level.nodeName}</span>
                )}
              </span>
            ))}
          </>
        )}
        {/* Auto-save indicator */}
        {isDirty && <span className="text-yellow-500 text-xs">saving...</span>}
        {showSaved && !isDirty && (
          <span className="text-green-500 text-xs flex items-center gap-1">
            <Check className="w-3 h-3" /> saved
          </span>
        )}
      </div>

      {/* Center: Search */}
      {archigraphDoc && (
        <div className="flex items-center relative">
          <Search className="w-4 h-4 text-gray-500 absolute left-2.5 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search nodes & edges..."
            className="w-64 bg-gray-800 text-gray-200 text-sm rounded-lg pl-8 pr-8 py-1.5 border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-500"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('');
                searchInputRef.current?.focus();
              }}
              className="absolute right-2 text-gray-500 hover:text-gray-300 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Nav links */}
        {!window.electronAPI && (
          <button
            onClick={() => navigate('/')}
            className="p-2 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors flex items-center gap-1.5"
            title="Home"
          >
            <Home className="w-4 h-4" />
            <span className="text-sm hidden sm:inline">Home</span>
          </button>
        )}
        {archigraphDoc && onOpenSchemaEditor && (
          <button
            onClick={onOpenSchemaEditor}
            className="p-2 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors flex items-center gap-1.5"
            title="Edit Schema"
          >
            <Settings2 className="w-4 h-4" />
            <span className="text-sm hidden sm:inline">Schema</span>
          </button>
        )}
        {schemaId && !onOpenSchemaEditor && (
          <button
            onClick={() => navigate(`/${schemaId}/edit`)}
            className="p-2 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors flex items-center gap-1.5"
            title="Edit Schema"
          >
            <Settings2 className="w-4 h-4" />
            <span className="text-sm hidden sm:inline">Schema</span>
          </button>
        )}

        {onOpenAgents && (
          <button
            onClick={onOpenAgents}
            className="p-2 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors flex items-center gap-1.5"
            title="Agent Workflows"
          >
            <Bot className="w-4 h-4" />
            <span className="text-sm hidden sm:inline">Agents</span>
          </button>
        )}

        <span className="w-px h-6 bg-gray-700 mx-1" />

        {archigraphDoc && window.electronAPI && onBuild && (
          <button
            onClick={onBuild}
            className="p-2 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors flex items-center gap-1.5"
            title="Build workspaces for implementable nodes"
          >
            <Hammer className="w-4 h-4" />
            <span className="text-sm hidden sm:inline">Build</span>
          </button>
        )}

        {archigraphDoc && window.electronAPI?.ai && (
          <button
            onClick={useChatStore.getState().togglePanel}
            className="p-2 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors flex items-center gap-1.5"
            title="AI Editor"
          >
            <Sparkles className="w-4 h-4" />
            <span className="text-sm hidden sm:inline">AI</span>
          </button>
        )}
      </div>
    </div>
  );
}
