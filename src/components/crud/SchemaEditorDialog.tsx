import { useState, useEffect } from 'react';
import { Dialog } from './Dialog';
import { ConfirmDialog } from './ConfirmDialog';
import { Save, Download, RotateCcw, AlertCircle, CheckCircle } from 'lucide-react';
import { useSchemaStore } from '../../stores/schemaStore';
import { serializeSchema } from '../../lib/schema/parser';

interface SchemaEditorDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SchemaEditorDialog({ isOpen, onClose }: SchemaEditorDialogProps) {
  const { schema, loadSchema, loadDefaultSchema } = useSchemaStore();
  const [yamlContent, setYamlContent] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  useEffect(() => {
    if (isOpen && schema) {
      // Serialize current schema to YAML
      try {
        const yaml = serializeSchema(schema);
        setYamlContent(yaml);
        setError(null);
        setIsDirty(false);
      } catch (e) {
        setError('Failed to serialize schema');
      }
    }
  }, [isOpen, schema]);

  if (!isOpen) {
    return null;
  }

  const handleChange = (value: string) => {
    setYamlContent(value);
    setIsDirty(true);
    setError(null);
    setSuccess(null);
  };

  const handleApply = () => {
    try {
      loadSchema(yamlContent);
      setSuccess('Schema applied successfully');
      setIsDirty(false);
      setTimeout(() => setSuccess(null), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to parse schema');
    }
  };

  const handleReset = () => {
    loadDefaultSchema();
    setSuccess('Reset to default schema');
    setIsDirty(false);
    setTimeout(() => {
      setSuccess(null);
      // Re-serialize the default schema
      if (schema) {
        try {
          const yaml = serializeSchema(schema);
          setYamlContent(yaml);
        } catch {
          // ignore
        }
      }
    }, 1000);
  };

  const handleDownload = () => {
    const blob = new Blob([yamlContent], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'schema.yaml';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClose = () => {
    if (isDirty) {
      setShowDiscardConfirm(true);
      return;
    }
    onClose();
  };

  return (
    <>
    <Dialog onClose={handleClose} title="Schema Editor" maxWidth="xl">
      <div className="space-y-4">
        {/* Info Banner */}
        <div className="bg-gray-800 rounded-lg p-3 text-xs text-gray-400">
          <p>
            Edit the schema YAML to customize layers, node kinds, edge kinds, fields,
            connection rules, and form layouts. Changes will be applied when you click
            "Apply Changes".
          </p>
        </div>

        {/* Status Messages */}
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-900/30 border border-red-700 rounded-lg text-red-400 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 p-3 bg-green-900/30 border border-green-700 rounded-lg text-green-400 text-sm">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* YAML Editor */}
        <div className="relative">
          <textarea
            value={yamlContent}
            onChange={(e) => handleChange(e.target.value)}
            className="w-full h-[500px] px-4 py-3 bg-gray-900 text-gray-200 text-sm font-mono rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            spellCheck={false}
          />
          {isDirty && (
            <span className="absolute top-2 right-2 text-xs text-yellow-500">
              Unsaved changes
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-between items-center pt-4 border-t border-gray-700">
          <div className="flex gap-2">
            <button
              onClick={handleReset}
              className="px-3 py-2 text-sm text-gray-400 hover:text-gray-300 flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset to Default
            </button>
            <button
              onClick={handleDownload}
              className="px-3 py-2 text-sm text-gray-400 hover:text-gray-300 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download
            </button>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-sm text-gray-400 hover:text-gray-300"
            >
              Cancel
            </button>
            <button
              onClick={handleApply}
              disabled={!isDirty}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm rounded flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Apply Changes
            </button>
          </div>
        </div>
      </div>
    </Dialog>

    {showDiscardConfirm && (
      <ConfirmDialog
        title="Unsaved Changes"
        message="You have unsaved changes. Are you sure you want to close?"
        confirmLabel="Discard"
        onConfirm={() => {
          setShowDiscardConfirm(false);
          onClose();
        }}
        onCancel={() => setShowDiscardConfirm(false)}
      />
    )}
    </>
  );
}
