interface MultiKindSelectProps {
  label: string;
  allItems: { id: string; label: string }[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

export function MultiKindSelect({ label, allItems, selected, onChange }: MultiKindSelectProps) {
  const toggle = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-400 mb-2">{label}</label>
      <div className="space-y-1 max-h-48 overflow-y-auto border border-gray-700 rounded p-2 bg-gray-800/50">
        {allItems.length === 0 && (
          <p className="text-xs text-gray-600 py-1">No items available</p>
        )}
        {allItems.map((item) => (
          <label key={item.id} className="flex items-center gap-2 py-0.5 cursor-pointer hover:bg-gray-700/30 px-1 rounded">
            <input
              type="checkbox"
              checked={selected.includes(item.id)}
              onChange={() => toggle(item.id)}
              className="rounded border-gray-600 text-blue-500 focus:ring-blue-500 focus:ring-offset-0 bg-gray-700"
            />
            <span className="text-sm text-gray-300">{item.label}</span>
            <span className="text-xs text-gray-600">({item.id})</span>
          </label>
        ))}
      </div>
    </div>
  );
}
