import { useState, useEffect, useMemo } from 'react';
import { Dialog } from './Dialog';
import { SelectField, TextField, TagsField } from '../forms';
import { useDocumentStore, useSchemaStore } from '../../stores';
import { filterValidTargetNodes, isConnectionValid } from '../../lib/validation/connectionValidator';
import type { Edge } from '../../types/archigraph';

interface EditEdgeDialogProps {
  edgeIndex: number;
  onClose: () => void;
}

export function EditEdgeDialog({ edgeIndex, onClose }: EditEdgeDialogProps) {
  const schema = useSchemaStore((state) => state.schema);
  const document = useDocumentStore((state) => state.document);
  const updateEdge = useDocumentStore((state) => state.updateEdge);

  const originalEdge = document?.edges[edgeIndex];
  const [data, setData] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (originalEdge) {
      setData({ ...originalEdge });
    }
  }, [originalEdge]);

  if (!originalEdge || !document) {
    return (
      <Dialog title="Edit Edge" onClose={onClose}>
        <div className="text-gray-400">Edge not found</div>
      </Dialog>
    );
  }

  // Get the source node for filtering valid targets
  const fromNode = useMemo(() => {
    if (!data.from || !document?.nodes) return null;
    return document.nodes.find((n) => n.id === data.from) || null;
  }, [data.from, document?.nodes]);

  // Filter valid target nodes based on connection rules
  const validTargetNodes = useMemo(() => {
    if (!fromNode || !document?.nodes) {
      return document?.nodes || [];
    }
    return filterValidTargetNodes(
      String(data.kind),
      fromNode,
      document.nodes,
      schema.connectionRules
    );
  }, [data.kind, fromNode, document?.nodes, schema.connectionRules]);

  const nodeOptions = document.nodes.map((n) => ({
    value: n.id,
    label: n.name ? `${n.name} (${n.id})` : n.id,
  }));

  const targetNodeOptions = validTargetNodes.map((n) => ({
    value: n.id,
    label: n.name ? `${n.name} (${n.id})` : n.id,
  }));

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.kind) {
      newErrors.kind = 'Kind is required';
    }

    if (!data.from) {
      newErrors.from = 'From node is required';
    } else if (!document.nodes.some((n) => n.id === data.from)) {
      newErrors.from = 'Node not found';
    }

    if (!data.to) {
      newErrors.to = 'To node is required';
    } else if (!document.nodes.some((n) => n.id === data.to)) {
      newErrors.to = 'Node not found';
    }

    if (data.from === data.to && data.from) {
      newErrors.to = 'Cannot create self-referencing edge';
    }

    // Validate connection rules
    if (data.kind && data.from && data.to && document?.nodes) {
      const fromNodeForValidation = document.nodes.find((n) => n.id === data.from);
      const toNodeForValidation = document.nodes.find((n) => n.id === data.to);
      if (fromNodeForValidation && toNodeForValidation) {
        const isValid = isConnectionValid(
          String(data.kind),
          fromNodeForValidation.kind,
          toNodeForValidation.kind,
          schema.connectionRules
        );
        if (!isValid) {
          newErrors.to = `Invalid connection: "${data.kind}" cannot connect "${fromNodeForValidation.kind}" to "${toNodeForValidation.kind}"`;
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    const updates: Partial<Edge> = {
      kind: String(data.kind),
      from: String(data.from),
      to: String(data.to),
    };

    if (data.layer) {
      updates.layer = String(data.layer);
    } else {
      updates.layer = undefined;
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

    if (data.x && Object.keys(data.x as object).length > 0) {
      updates.x = data.x as Record<string, unknown>;
    }

    updateEdge(edgeIndex, updates);
    onClose();
  };

  const updateField = (key: string, value: unknown) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <Dialog
      title="Edit Edge"
      onClose={onClose}
      maxWidth="md"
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
      <div className="space-y-4">
        <SelectField
          label="Kind"
          value={String(data.kind || '')}
          onChange={(v) => {
            updateField('kind', v);
            // Note: Connection validation will happen on submit
          }}
          options={Object.entries(schema.edgeKinds).map(([id, def]) => ({
            value: id,
            label: def.label,
          }))}
          required
          error={errors.kind}
        />

        <SelectField
          label="From"
          value={String(data.from || '')}
          onChange={(v) => updateField('from', v)}
          options={nodeOptions}
          placeholder="Select source node..."
          required
          error={errors.from}
        />

        <SelectField
          label="To"
          value={String(data.to || '')}
          onChange={(v) => updateField('to', v)}
          options={targetNodeOptions}
          placeholder="Select target node..."
          required
          error={errors.to}
        />

        <SelectField
          label="Layer"
          value={String(data.layer || '')}
          onChange={(v) => updateField('layer', v || undefined)}
          options={[
            { value: '', label: 'None' },
            ...Object.entries(schema.layers).map(([id, def]) => ({
              value: id,
              label: def.label,
            })),
          ]}
        />

        <TextField
          label="Type"
          value={String(data.type || '')}
          onChange={(v) => updateField('type', v || undefined)}
          description="Sub-type classification"
        />

        <TagsField
          label="Tags"
          value={(data.tags as string[]) || []}
          onChange={(v) => updateField('tags', v)}
        />
      </div>
    </Dialog>
  );
}
