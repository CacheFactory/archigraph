import { useState, useCallback, useMemo, useEffect } from 'react';
import { X, Save, Sparkles } from 'lucide-react';
import { useSchemaStore, useDocumentStore } from '../../stores';
import { useProjectStore } from '../../stores/projectStore';
import { useChatStore } from '../../stores/chatStore';
import { serializeSchema } from '../../lib/schema/parser';
import { computeSchemaUsage } from '../../lib/schema/usage';
import type { ResolvedSchema } from '../../types/schema';
import { NodeKindsTab } from './NodeKindsTab';
import { EdgeKindsTab } from './EdgeKindsTab';
import { ConfirmDialog } from '../crud/ConfirmDialog';
import { ChatPanel } from '../chat/ChatPanel';

type TabId = 'nodes' | 'edges' | 'aiPrompt';

const TABS: { id: TabId; label: string }[] = [
  { id: 'nodes', label: 'Nodes' },
  { id: 'edges', label: 'Edges' },
  { id: 'aiPrompt', label: 'AI Prompt' },
];

interface SchemaEditorPanelProps {
  onClose: () => void;
}

export function SchemaEditorPanel({ onClose }: SchemaEditorPanelProps) {
  const schema = useSchemaStore((s) => s.schema);
  const loadSchemaToStore = useSchemaStore((s) => s.loadSchema);
  const document = useDocumentStore((s) => s.document);
  const projectDir = useProjectStore((s) => s.projectDir);

  const [draft, setDraft] = useState<ResolvedSchema>(() => structuredClone(schema));
  const [isDirty, setIsDirty] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('nodes');
  const [edgeNavigationTarget, setEdgeNavigationTarget] = useState<string | null>(null);
  const [edgeNavKey, setEdgeNavKey] = useState(0);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usage = useMemo(() => computeSchemaUsage(document), [document]);

  // Switch chat context to schema when panel opens, restore on close
  useEffect(() => {
    const prev = useChatStore.getState().editorContext;
    useChatStore.getState().setEditorContext('schema');
    return () => {
      useChatStore.getState().setEditorContext(prev);
    };
  }, []);

  const updateDraft = useCallback((updater: (prev: ResolvedSchema) => ResolvedSchema) => {
    setDraft((prev) => {
      const next = updater(prev);
      setIsDirty(true);
      return next;
    });
  }, []);

  const handleSave = async () => {
    try {
      const yaml = serializeSchema(draft);
      loadSchemaToStore(yaml);

      // Persist to storage
      if (projectDir && window.electronAPI) {
        await window.electronAPI.fs.writeFile(`${projectDir}/schema.yaml`, yaml);
      }

      setIsDirty(false);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleClose = () => {
    if (isDirty) {
      setShowDiscardConfirm(true);
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-gray-950 flex flex-col">
      {/* Header */}
      <div className="h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={handleClose}
            className="p-1.5 text-gray-400 hover:text-gray-200 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <span className="text-gray-300 font-medium">Schema Editor</span>
          {isDirty && <span className="text-yellow-500 text-sm">*</span>}
          {error && <span className="text-red-400 text-sm">{error}</span>}
        </div>
        <div className="flex items-center gap-2">
          {window.electronAPI?.ai && (
            <button
              onClick={() => useChatStore.getState().togglePanel()}
              className="p-2 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
              title="AI Schema Editor"
            >
              <Sparkles className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={!isDirty}
            className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm transition-colors"
          >
            <Save className="w-4 h-4" />
            Save Changes
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-800 bg-gray-900/50 shrink-0">
        <div className="flex gap-0 px-4">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setEdgeNavigationTarget(null);
                setActiveTab(tab.id);
              }}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'nodes' && (
          <NodeKindsTab
            draft={draft}
            updateDraft={updateDraft}
            usage={usage}
            onNavigateToEdge={(edgeId) => {
              setEdgeNavigationTarget(edgeId);
              setEdgeNavKey((k) => k + 1);
              setActiveTab('edges');
            }}
          />
        )}
        {activeTab === 'edges' && (
          <EdgeKindsTab
            key={edgeNavigationTarget ? `nav-${edgeNavKey}` : 'default'}
            draft={draft}
            updateDraft={updateDraft}
            usage={usage}
            initialSelectedId={edgeNavigationTarget}
          />
        )}
        {activeTab === 'aiPrompt' && (
          <div className="h-full flex flex-col p-6 max-w-4xl">
            <div className="mb-4">
              <h3 className="text-sm font-medium text-gray-200 mb-1">Schema AI Prompt</h3>
              <p className="text-xs text-gray-500">
                This prompt is injected into the AI architecture editor's system message. Use it to describe
                domain-specific conventions, naming patterns, required fields, or architectural guidance
                that the AI should follow when editing documents using this schema.
              </p>
            </div>
            <textarea
              value={draft.aiPrompt}
              onChange={(e) =>
                updateDraft((prev) => ({ ...prev, aiPrompt: e.target.value }))
              }
              placeholder="e.g. When adding AWS resources, always populate x.aws.region and x.aws.service. Group microservices under the runtime layer. Every datastore must have x.security.dataClassification set..."
              className="flex-1 bg-gray-800 text-gray-200 text-sm rounded-lg px-4 py-3 resize-none border border-gray-700 focus:border-blue-500 focus:outline-none placeholder-gray-600 font-mono leading-relaxed"
            />
          </div>
        )}
      </div>

      <ChatPanel />

      {showDiscardConfirm && (
        <ConfirmDialog
          title="Unsaved Changes"
          message="You have unsaved changes. Discard them?"
          confirmLabel="Discard"
          onConfirm={onClose}
          onCancel={() => setShowDiscardConfirm(false)}
        />
      )}
    </div>
  );
}
