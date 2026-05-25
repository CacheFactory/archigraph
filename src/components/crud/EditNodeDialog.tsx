import { useState, useEffect } from 'react';
import { Dialog } from './Dialog';
import { DynamicForm } from '../forms/DynamicForm';
import { useDocumentStore, useSchemaStore } from '../../stores';
import type { Node } from '../../types/archigraph';

interface EditNodeDialogProps {
  nodeId: string;
  onClose: () => void;
}

export function EditNodeDialog({ nodeId, onClose }: EditNodeDialogProps) {
  const schema = useSchemaStore((state) => state.schema);
  const getNode = useDocumentStore((state) => state.getNode);
  const updateNode = useDocumentStore((state) => state.updateNode);
  const document = useDocumentStore((state) => state.document);

  const originalNode = getNode(nodeId);
  const [data, setData] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (originalNode) {
      setData({ ...originalNode });
    }
  }, [originalNode]);

  if (!originalNode) {
    return (
      <Dialog title="Edit Node" onClose={onClose}>
        <div className="text-gray-400">Node not found: {nodeId}</div>
      </Dialog>
    );
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.id || String(data.id).trim() === '') {
      newErrors.id = 'ID is required';
    } else if (
      data.id !== nodeId &&
      document?.nodes.some((n) => n.id === data.id)
    ) {
      newErrors.id = 'A node with this ID already exists';
    }

    if (!data.kind) {
      newErrors.kind = 'Kind is required';
    }

    if (!data.layer) {
      newErrors.layer = 'Layer is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    // Build the updated node
    const updates: Partial<Node> = {};

    // Handle ID change (need to update edges too)
    if (data.id !== nodeId) {
      updates.id = String(data.id);
    }

    updates.kind = String(data.kind);
    updates.layer = String(data.layer);

    if (data.name) {
      updates.name = String(data.name);
    } else {
      updates.name = undefined;
    }

    if (data.type) {
      updates.type = String(data.type);
    } else {
      updates.type = undefined;
    }

    if (data.tags && (data.tags as string[]).length > 0) {
      updates.tags = data.tags as string[];
    } else {
      updates.tags = undefined;
    }

    // Handle extension fields
    if (data.x && Object.keys(data.x as object).length > 0) {
      updates.x = data.x as Record<string, unknown>;
    } else {
      updates.x = undefined;
    }

    // Handle locator
    if (data.locator) {
      updates.locator = data.locator as Node['locator'];
    }

    // Handle links
    if (data.links && Object.keys(data.links as object).length > 0) {
      updates.links = data.links as Record<string, string>;
    }

    updateNode(nodeId, updates);
    onClose();
  };

  return (
    <Dialog
      title="Edit Node"
      onClose={onClose}
      maxWidth="lg"
      footer={
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-300 hover:text-gray-100 hover:bg-gray-800 rounded"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      }
    >
      <DynamicForm
        schema={schema}
        entityType="node"
        kind={String(data.kind || '')}
        layer={String(data.layer || '')}
        data={data}
        onChange={setData}
        errors={errors}
      />
    </Dialog>
  );
}
