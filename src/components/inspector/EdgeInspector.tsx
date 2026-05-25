import { useDocumentStore, useSchemaStore } from '../../stores';

interface EdgeInspectorProps {
  edgeIndex: number;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function EdgeInspector({ edgeIndex, onEdit, onDelete }: EdgeInspectorProps) {
  const document = useDocumentStore((state) => state.document);
  const getNode = useDocumentStore((state) => state.getNode);
  const schema = useSchemaStore((state) => state.schema);

  if (!document || edgeIndex < 0 || edgeIndex >= document.edges.length) {
    return (
      <div className="p-4 text-gray-400">
        Edge not found
      </div>
    );
  }

  const edge = document.edges[edgeIndex];
  const kindDef = schema.edgeKinds[edge.kind];
  const layerDef = edge.layer ? schema.layers[edge.layer] : null;

  const fromNode = getNode(edge.from);
  const toNode = getNode(edge.to);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-100">
            {kindDef?.label || edge.kind}
          </h2>
          <div className="text-sm text-gray-400 mt-1">
            {fromNode?.name || edge.from} → {toNode?.name || edge.to}
          </div>
        </div>
        <div className="flex gap-2">
          {onEdit && (
            <button
              onClick={onEdit}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Edit
            </button>
          )}
          {onDelete && (
            <button
              onClick={onDelete}
              className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Core properties */}
      <div className="space-y-3">
        <PropertySection title="Connection">
          <PropertyRow label="Kind" value={edge.kind} />
          <PropertyRow label="From" value={`${fromNode?.name || edge.from} (${edge.from})`} />
          <PropertyRow label="To" value={`${toNode?.name || edge.to} (${edge.to})`} />
          {edge.layer && (
            <PropertyRow label="Layer" value={layerDef?.label || edge.layer} />
          )}
          {edge.type && <PropertyRow label="Type" value={edge.type} />}
        </PropertySection>

        {/* Tags */}
        {edge.tags && edge.tags.length > 0 && (
          <PropertySection title="Tags">
            <div className="flex flex-wrap gap-1">
              {edge.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 text-xs bg-gray-700 text-gray-300 rounded"
                >
                  {tag}
                </span>
              ))}
            </div>
          </PropertySection>
        )}

        {/* Semantics */}
        {edge.semantics && (
          <PropertySection title="Semantics">
            {edge.semantics.action && (
              <PropertyRow label="Action" value={edge.semantics.action} />
            )}
            {edge.semantics.operation && (
              <PropertyRow label="Operation" value={edge.semantics.operation} />
            )}
            {edge.semantics.description && (
              <p className="text-sm text-gray-300 mt-1">{edge.semantics.description}</p>
            )}
          </PropertySection>
        )}

        {/* Data */}
        {edge.data && (
          <PropertySection title="Data">
            {edge.data.request && (
              <div className="mb-2">
                <span className="text-xs font-medium text-gray-500 uppercase">Request</span>
                <DataFields data={edge.data.request} />
              </div>
            )}
            {edge.data.response && (
              <div className="mb-2">
                <span className="text-xs font-medium text-gray-500 uppercase">Response</span>
                <DataFields data={edge.data.response} />
              </div>
            )}
            {edge.data.fields && edge.data.fields.length > 0 && (
              <PropertyRow label="Fields" value={edge.data.fields.join(', ')} />
            )}
            {edge.data.queries && edge.data.queries.length > 0 && (
              <div className="mb-2">
                <span className="text-xs font-medium text-gray-500 uppercase">Queries</span>
                {edge.data.queries.map((q, i) => (
                  <pre key={i} className="text-xs text-gray-300 bg-gray-800 rounded p-2 mt-1 overflow-x-auto whitespace-pre-wrap">{String(q)}</pre>
                ))}
              </div>
            )}
            {edge.data.query && (
              <div className="mb-2">
                <span className="text-xs font-medium text-gray-500 uppercase">Query</span>
                <pre className="text-xs text-gray-300 bg-gray-800 rounded p-2 mt-1 overflow-x-auto whitespace-pre-wrap">{edge.data.query}</pre>
              </div>
            )}
            {edge.data.returns && edge.data.returns.length > 0 && (
              <PropertyRow label="Returns" value={edge.data.returns.join(', ')} />
            )}
            {edge.data.key && (
              <PropertyRow label="Key" value={String(edge.data.key)} />
            )}
            {edge.data.value != null && (
              <div className="mb-2">
                <span className="text-xs font-medium text-gray-500 uppercase">Value</span>
                {typeof edge.data.value === 'object' && !Array.isArray(edge.data.value)
                  ? <DataFields data={edge.data.value as Record<string, unknown>} />
                  : <p className="text-sm text-gray-300 mt-1">{String(edge.data.value)}</p>
                }
              </div>
            )}
            {edge.data.ttl && (
              <PropertyRow label="TTL" value={`${edge.data.ttl}s`} />
            )}
          </PropertySection>
        )}

        {/* Extension fields (x.*) */}
        {edge.x && Object.keys(edge.x).length > 0 && (
          <PropertySection title="Custom Fields">
            <ExtensionFields data={edge.x} prefix="x" />
          </PropertySection>
        )}
      </div>
    </div>
  );
}

function PropertySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-medium text-gray-400 mb-2">{title}</h3>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function PropertyRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <span className="text-gray-500 min-w-[80px]">{label}:</span>
      <span className="text-gray-200 break-all">{value}</span>
    </div>
  );
}

function DataFields({ data }: { data: Record<string, unknown> }) {
  return (
    <div className="mt-1 space-y-1">
      {Object.entries(data).map(([key, value]) => {
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          return (
            <div key={key} className="ml-2">
              <span className="text-xs text-gray-400">{key}:</span>
              <DataFields data={value as Record<string, unknown>} />
            </div>
          );
        }
        return (
          <PropertyRow
            key={key}
            label={key}
            value={Array.isArray(value) ? value.join(', ') : String(value)}
          />
        );
      })}
    </div>
  );
}

function ExtensionFields({ data, prefix }: { data: Record<string, unknown>; prefix: string }) {
  return (
    <div className="space-y-1">
      {Object.entries(data).map(([key, value]) => {
        const fullKey = `${prefix}.${key}`;
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          return (
            <div key={key} className="ml-2">
              <span className="text-sm text-gray-400">{key}:</span>
              <ExtensionFields data={value as Record<string, unknown>} prefix={fullKey} />
            </div>
          );
        }
        return (
          <PropertyRow
            key={key}
            label={key}
            value={Array.isArray(value) ? value.join(', ') : String(value)}
          />
        );
      })}
    </div>
  );
}
