import { useFilterStore } from '../../stores';

export function TagFilter() {
  const availableTags = useFilterStore((state) => state.availableTags);
  const enabledTags = useFilterStore((state) => state.enabledTags);
  const toggleTag = useFilterStore((state) => state.toggleTag);
  const setAllTags = useFilterStore((state) => state.setAllTags);

  if (availableTags.length === 0) return null;

  const allEnabled = availableTags.every((t) => enabledTags.has(t));
  const noneEnabled = availableTags.every((t) => !enabledTags.has(t));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-300">Tags</h3>
        <div className="flex gap-1">
          <button
            onClick={() => setAllTags(true)}
            className={`px-2 py-0.5 text-xs rounded ${
              allEnabled ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setAllTags(false)}
            className={`px-2 py-0.5 text-xs rounded ${
              noneEnabled ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            None
          </button>
        </div>
      </div>
      <div className="space-y-1 max-h-48 overflow-y-auto">
        {availableTags.map((tag) => (
          <label
            key={tag}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-gray-800 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={enabledTags.has(tag)}
              onChange={() => toggleTag(tag)}
              className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-900"
            />
            <span className="text-sm text-gray-300">{tag}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
