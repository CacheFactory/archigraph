import { useState } from 'react';
import { Dialog } from './Dialog';
import { DynamicForm } from '../forms/DynamicForm';
import { useDocumentStore, useSchemaStore } from '../../stores';
import { generateUid } from '../../lib/uid';
import type { Node } from '../../types/archigraph';

interface CreateNodeDialogProps {
  onClose: () => void;
}

export function CreateNodeDialog({ onClose }: CreateNodeDialogProps) {
  const schema = useSchemaStore((state) => state.schema);
  const addNode = useDocumentStore((state) => state.addNode);
  const document = useDocumentStore((state) => state.document);

  const [data, setData] = useState<Record<string, unknown>>({
    id: '',
    name: '',
    kind: Object.keys(schema.nodeKinds)[0] || '',
    layer: Object.keys(schema.layers)[0] || '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.id || String(data.id).trim() === '') {
      newErrors.id = 'ID is required';
    } else if (document?.nodes.some((n) => n.id === data.id)) {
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

    // Clean up empty values
    const node: Node = {
      id: String(data.id),
      uuid: generateUid(),
      kind: String(data.kind),
      layer: String(data.layer),
    };

    if (data.name) node.name = String(data.name);
    if (data.type) node.type = String(data.type);
    if (data.tags && (data.tags as string[]).length > 0) {
      node.tags = data.tags as string[];
    }
    if (data.x) node.x = data.x as Record<string, unknown>;

    addNode(node);
    onClose();
  };

  return (
    <Dialog
      title="Create Node"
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
            Create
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
