import { useFilterStore, useSchemaStore } from '../../stores';
import { getSortedLayers } from '../../lib/schema/resolver';

export function LayerFilter() {
  const schema = useSchemaStore((state) => state.schema);
  const availableLayers = useFilterStore((state) => state.availableLayers);
  const enabledLayers = useFilterStore((state) => state.enabledLayers);
  const toggleLayer = useFilterStore((state) => state.toggleLayer);
  const setAllLayers = useFilterStore((state) => state.setAllLayers);

  const sortedLayers = getSortedLayers(schema);
  const filteredLayers = sortedLayers.filter((l) => availableLayers.includes(l.id));

  const allEnabled = availableLayers.every((l) => enabledLayers.has(l));
  const noneEnabled = availableLayers.every((l) => !enabledLayers.has(l));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-300">Layers</h3>
        <div className="flex gap-1">
          <button
            onClick={() => setAllLayers(true)}
            className={`px-2 py-0.5 text-xs rounded ${
              allEnabled ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setAllLayers(false)}
            className={`px-2 py-0.5 text-xs rounded ${
              noneEnabled ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            None
          </button>
        </div>
      </div>
      <div className="space-y-1">
        {filteredLayers.map((layer) => (
          <label
            key={layer.id}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-gray-800 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={enabledLayers.has(layer.id)}
              onChange={() => toggleLayer(layer.id)}
              className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-900"
            />
            <span className="text-sm text-gray-300">{layer.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
