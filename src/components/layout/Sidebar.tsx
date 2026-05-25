import { useState, useCallback } from 'react';
import { PanelLeftClose, PanelLeftOpen, Wrench } from 'lucide-react';
import { LayerFilter, KindFilter, TagFilter, ViewSelector } from '../filters';
import { useDocumentStore } from '../../stores';

export function Sidebar() {
  const document = useDocumentStore((state) => state.document);
  const parseErrors = useDocumentStore((state) => state.parseErrors);
  const validationErrors = useDocumentStore((state) => state.validationErrors);
  const fixWarnings = useDocumentStore((state) => state.fixWarnings);
  const [collapsed, setCollapsed] = useState(false);
  const [fixResult, setFixResult] = useState<string | null>(null);

  const handleFix = useCallback(() => {
    const count = fixWarnings();
    if (count > 0) {
      setFixResult(`Fixed ${count} issue${count > 1 ? 's' : ''}`);
      setTimeout(() => setFixResult(null), 3000);
    }
  }, [fixWarnings]);

  return (
    <>
      {/* Collapsed rail - always in flex flow */}
      <div className="w-10 bg-gray-900 border-r border-gray-800 flex flex-col items-center pt-2 shrink-0">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Expanded panel - overlays the graph */}
      {!collapsed && (
        <div className="absolute left-10 top-0 bottom-0 w-64 bg-gray-900 border-r border-gray-800 flex flex-col z-20">
          <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
            <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">Filters</span>
            <button
              onClick={() => setCollapsed(true)}
              className="p-1 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {!document ? (
            <div className="p-4 overflow-y-auto">
              <div className="text-gray-400 text-sm">
                <p>No document loaded.</p>
                <p className="mt-2">Upload a YAML file to get started.</p>
              </div>
              {parseErrors.length > 0 && (
                <div className="mt-4 p-3 bg-red-900/30 border border-red-800 rounded">
                  <h3 className="text-sm font-medium text-red-400 mb-2">Parse Errors</h3>
                  {parseErrors.map((error, i) => (
                    <p key={i} className="text-xs text-red-300">{error}</p>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 overflow-y-auto flex-1" style={{ minHeight: 0 }}>
              <div className="space-y-6">
                {/* View selector */}
                <ViewSelector />

                {/* Layer filter */}
                <LayerFilter />

                {/* Node kind filter */}
                <KindFilter type="node" />

                {/* Edge kind filter */}
                <KindFilter type="edge" />

                {/* Tag filter */}
                <TagFilter />

                {/* Validation warnings */}
                {validationErrors.length > 0 && (
                  <div className="p-3 bg-yellow-900/30 border border-yellow-800 rounded">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-medium text-yellow-400">
                        Warnings ({validationErrors.length})
                      </h3>
                      <button
                        onClick={handleFix}
                        className="flex items-center gap-1 px-1.5 py-0.5 text-xs text-yellow-400 hover:text-yellow-300 hover:bg-yellow-900/50 rounded transition-colors"
                        title="Auto-fix warnings"
                      >
                        <Wrench className="w-3 h-3" />
                        Fix
                      </button>
                    </div>
                    {fixResult && (
                      <p className="text-xs text-green-400 mb-1">{fixResult}</p>
                    )}
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {validationErrors.slice(0, 5).map((error, i) => (
                        <p key={i} className="text-xs text-yellow-300">{error}</p>
                      ))}
                      {validationErrors.length > 5 && (
                        <p className="text-xs text-yellow-500">
                          ...and {validationErrors.length - 5} more
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
