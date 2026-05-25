import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Plus, Pencil, Trash2, FolderOpen } from 'lucide-react';
import { useWorkspaceStore } from '../stores/workspaceStore';

export function HomePage() {
  const navigate = useNavigate();
  const schemas = useWorkspaceStore((s) => s.schemas);
  const documents = useWorkspaceStore((s) => s.documents);
  const createSchema = useWorkspaceStore((s) => s.createSchema);
  const deleteSchema = useWorkspaceStore((s) => s.deleteSchema);
  const createDocument = useWorkspaceStore((s) => s.createDocument);
  const deleteDocument = useWorkspaceStore((s) => s.deleteDocument);

  const [newSchemaName, setNewSchemaName] = useState('');
  const [showNewSchema, setShowNewSchema] = useState(false);
  const [newDocSchemaId, setNewDocSchemaId] = useState<string | null>(null);
  const [newDocName, setNewDocName] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'schema' | 'doc'; schemaId: string; docId?: string } | null>(null);

  const handleCreateSchema = () => {
    if (!newSchemaName.trim()) return;
    createSchema(newSchemaName.trim(), '');
    setNewSchemaName('');
    setShowNewSchema(false);
  };

  const handleCreateDoc = (schemaId: string) => {
    if (!newDocName.trim()) return;
    createDocument(schemaId, newDocName.trim(), '');
    setNewDocName('');
    setNewDocSchemaId(null);
  };

  const handleDelete = () => {
    if (!deleteConfirm) return;
    if (deleteConfirm.type === 'schema') {
      deleteSchema(deleteConfirm.schemaId);
    } else if (deleteConfirm.docId) {
      deleteDocument(deleteConfirm.schemaId, deleteConfirm.docId);
    }
    setDeleteConfirm(null);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <div className="border-b border-gray-800 bg-gray-900">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="w-7 h-7 text-blue-500" />
            <h1 className="text-xl font-semibold">ArchiGraph</h1>
          </div>
          <button
            onClick={() => setShowNewSchema(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            New Schema
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {/* New Schema Inline Form */}
        {showNewSchema && (
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-300 mb-3">Create New Schema</h3>
            <div className="flex gap-3">
              <input
                type="text"
                value={newSchemaName}
                onChange={(e) => setNewSchemaName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateSchema()}
                placeholder="Schema name..."
                className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-gray-100 text-sm focus:outline-none focus:border-blue-500"
                autoFocus
              />
              <button
                onClick={handleCreateSchema}
                disabled={!newSchemaName.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                Create
              </button>
              <button
                onClick={() => { setShowNewSchema(false); setNewSchemaName(''); }}
                className="px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {schemas.length === 0 && !showNewSchema && (
          <div className="text-center py-20 text-gray-500">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No schemas yet</p>
            <p className="text-sm mt-2">Create a schema to get started</p>
          </div>
        )}

        {/* Schema Groups */}
        {schemas.map((schema) => {
          const docs = documents[schema.id] || [];
          return (
            <div key={schema.id} className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
              {/* Schema Header */}
              <div className="px-5 py-4 flex items-center justify-between border-b border-gray-800">
                <div>
                  <h2 className="text-base font-medium text-gray-100">{schema.name}</h2>
                  {schema.description && (
                    <p className="text-sm text-gray-500 mt-0.5">{schema.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/${schema.id}/edit`)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-300 bg-gray-800 rounded hover:bg-gray-700 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit Schema
                  </button>
                  <button
                    onClick={() => setDeleteConfirm({ type: 'schema', schemaId: schema.id })}
                    className="p-1.5 text-gray-500 hover:text-red-400 transition-colors"
                    title="Delete Schema"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Documents List */}
              <div className="divide-y divide-gray-800/50">
                {docs.map((doc) => (
                  <div key={doc.id} className="px-5 py-3 flex items-center justify-between hover:bg-gray-800/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <FolderOpen className="w-4 h-4 text-gray-500" />
                      <span className="text-sm text-gray-300">{doc.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate(`/${schema.id}/${doc.id}`)}
                        className="px-3 py-1 text-sm text-blue-400 hover:text-blue-300 hover:bg-blue-900/20 rounded transition-colors"
                      >
                        Open
                      </button>
                      <button
                        onClick={() => setDeleteConfirm({ type: 'doc', schemaId: schema.id, docId: doc.id })}
                        className="p-1 text-gray-600 hover:text-red-400 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {docs.length === 0 && (
                  <div className="px-5 py-3 text-sm text-gray-600 italic">No archigraphs yet</div>
                )}

                {/* New Document Form */}
                {newDocSchemaId === schema.id ? (
                  <div className="px-5 py-3 flex gap-3">
                    <input
                      type="text"
                      value={newDocName}
                      onChange={(e) => setNewDocName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleCreateDoc(schema.id)}
                      placeholder="Archigraph name..."
                      className="flex-1 px-3 py-1.5 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500"
                      autoFocus
                    />
                    <button
                      onClick={() => handleCreateDoc(schema.id)}
                      disabled={!newDocName.trim()}
                      className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50"
                    >
                      Create
                    </button>
                    <button
                      onClick={() => { setNewDocSchemaId(null); setNewDocName(''); }}
                      className="px-3 py-1.5 bg-gray-700 text-gray-300 rounded text-sm hover:bg-gray-600"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="px-5 py-2">
                    <button
                      onClick={() => setNewDocSchemaId(schema.id)}
                      className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-300 transition-colors py-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      New Archigraph
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-base font-medium text-gray-100 mb-2">
              Delete {deleteConfirm.type === 'schema' ? 'Schema' : 'Archigraph'}?
            </h3>
            <p className="text-sm text-gray-400 mb-4">
              {deleteConfirm.type === 'schema'
                ? 'This will delete the schema and all its archigraphs. This action cannot be undone.'
                : 'This will delete the archigraph. This action cannot be undone.'}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
