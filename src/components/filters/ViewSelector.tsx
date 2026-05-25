import { useDocumentStore, useFilterStore } from '../../stores';

export function ViewSelector() {
  const document = useDocumentStore((state) => state.document);
  const selectedViewId = useFilterStore((state) => state.selectedViewId);
  const selectView = useFilterStore((state) => state.selectView);

  const views = document?.views || [];

  if (views.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-gray-300">Views</h3>
      <select
        value={selectedViewId || ''}
        onChange={(e) => selectView(e.target.value || null)}
        className="w-full px-3 py-2 bg-gray-800 text-gray-200 text-sm rounded border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">All (no filter)</option>
        {views.map((view) => (
          <option key={view.id} value={view.id}>
            {view.name}
          </option>
        ))}
      </select>
      {selectedViewId && (
        <p className="text-xs text-gray-500">
          {views.find((v) => v.id === selectedViewId)?.description}
        </p>
      )}
    </div>
  );
}
