import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useSchemaStore } from '../stores';
import { parseSchemaYaml } from '../lib/schema/parser';
import { resolveSchema } from '../lib/schema/resolver';
import { serializeSchema } from '../lib/schema/parser';
import type { ResolvedSchema } from '../types/schema';
import { NodeKindsTab } from '../components/schema-editor/NodeKindsTab';
import { EdgeKindsTab } from '../components/schema-editor/EdgeKindsTab';
import { ConfirmDialog } from '../components/crud/ConfirmDialog';

type TabId = 'nodes' | 'edges';

const TABS: { id: TabId; label: string }[] = [
  { id: 'nodes', label: 'Nodes' },
  { id: 'edges', label: 'Edges' },
];

export function SchemaEditorPage() {
  const { schemaId } = useParams<{ schemaId: string }>();
  const navigate = useNavigate();
  const getSchemaYaml = useWorkspaceStore((s) => s.getSchemaYaml);
  const saveSchemaYaml = useWorkspaceStore((s) => s.saveSchemaYaml);
  const updateSchemaEntry = useWorkspaceStore((s) => s.updateSchemaEntry);
  const schemas = useWorkspaceStore((s) => s.schemas);
  const loadSchemaToStore = useSchemaStore((s) => s.loadSchema);

  const [draft, setDraft] = useState<ResolvedSchema | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('nodes');
  const [edgeNavigationTarget, setEdgeNavigationTarget] = useState<string | null>(null);
  const [edgeNavKey, setEdgeNavKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const schemaEntry = schemas.find((s) => s.id === schemaId);

  // Load schema on mount
  useEffect(() => {
    if (!schemaId) return;
    const yaml = getSchemaYaml(schemaId);
    if (!yaml) {
      setError('Schema not found');
      return;
    }
    try {
      const parsed = parseSchemaYaml(yaml);
      const resolved = resolveSchema(parsed);
      setDraft(resolved);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [schemaId, getSchemaYaml]);

  const updateDraft = useCallback((updater: (prev: ResolvedSchema) => ResolvedSchema) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      setIsDirty(true);
      return next;
    });
  }, []);

  const handleSave = () => {
    if (!draft || !schemaId) return;
    try {
      const yaml = serializeSchema(draft);
      saveSchemaYaml(schemaId, yaml);
      loadSchemaToStore(yaml);
      updateSchemaEntry(schemaId, { name: draft.meta.name, description: draft.meta.description });
      setIsDirty(false);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleBack = () => {
    if (isDirty) {
      setShowDiscardConfirm(true);
      return;
    }
    navigate('/');
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button onClick={() => navigate('/')} className="text-blue-400 hover:text-blue-300">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-950 text-gray-100">
      {/* Header */}
      <div className="h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={handleBack}
            className="flex items-center gap-1.5 text-gray-400 hover:text-gray-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Back</span>
          </button>
          <span className="text-gray-600">|</span>
          <span className="text-gray-300 font-medium">
            {schemaEntry?.name || 'Schema'}
          </span>
          {isDirty && <span className="text-yellow-500 text-sm">*</span>}
        </div>
        <button
          onClick={handleSave}
          disabled={!isDirty}
          className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm transition-colors"
        >
          <Save className="w-4 h-4" />
          Save Changes
        </button>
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
            initialSelectedId={edgeNavigationTarget}
          />
        )}
      </div>

      {showDiscardConfirm && (
        <ConfirmDialog
          title="Unsaved Changes"
          message="You have unsaved changes. Discard them?"
          confirmLabel="Discard"
          onConfirm={() => navigate('/')}
          onCancel={() => setShowDiscardConfirm(false)}
        />
      )}
    </div>
  );
}
