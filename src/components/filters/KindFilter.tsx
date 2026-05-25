import { useFilterStore, useSchemaStore } from '../../stores';
import { getSortedNodeKinds, getSortedEdgeKinds } from '../../lib/schema/resolver';

interface KindFilterProps {
  type: 'node' | 'edge';
}

export function KindFilter({ type }: KindFilterProps) {
  const schema = useSchemaStore((state) => state.schema);

  const availableKinds = useFilterStore((state) =>
    type === 'node' ? state.availableNodeKinds : state.availableEdgeKinds
  );
  const enabledKinds = useFilterStore((state) =>
    type === 'node' ? state.enabledNodeKinds : state.enabledEdgeKinds
  );
  const toggleKind = useFilterStore((state) =>
    type === 'node' ? state.toggleNodeKind : state.toggleEdgeKind
  );
  const setAllKinds = useFilterStore((state) =>
    type === 'node' ? state.setAllNodeKinds : state.setAllEdgeKinds
  );

  const sortedKinds = type === 'node' ? getSortedNodeKinds(schema) : getSortedEdgeKinds(schema);
  const filteredKinds = sortedKinds.filter((k) => availableKinds.includes(k.id));

  const allEnabled = availableKinds.every((k) => enabledKinds.has(k));
  const noneEnabled = availableKinds.every((k) => !enabledKinds.has(k));

  const title = type === 'node' ? 'Node Kinds' : 'Edge Kinds';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-300">{title}</h3>
        <div className="flex gap-1">
          <button
            onClick={() => setAllKinds(true)}
            className={`px-2 py-0.5 text-xs rounded ${
              allEnabled ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setAllKinds(false)}
            className={`px-2 py-0.5 text-xs rounded ${
              noneEnabled ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            None
          </button>
        </div>
      </div>
      <div className="space-y-1 max-h-48 overflow-y-auto">
        {filteredKinds.map((kind) => (
          <label
            key={kind.id}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-gray-800 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={enabledKinds.has(kind.id)}
              onChange={() => toggleKind(kind.id)}
              className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-900"
            />
            {type === 'node' && (
              <span
                className="w-3 h-3 rounded-sm"
                style={{ backgroundColor: kind.ui.color }}
              />
            )}
            <span className="text-sm text-gray-300">{kind.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
