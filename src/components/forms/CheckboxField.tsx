interface CheckboxFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  readOnly?: boolean;
  error?: string;
  description?: string;
}

export function CheckboxField({
  label,
  checked,
  onChange,
  readOnly,
  error,
  description,
}: CheckboxFieldProps) {
  return (
    <div className="space-y-1">
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={checked || false}
          onChange={(e) => onChange(e.target.checked)}
          disabled={readOnly}
          className={`w-4 h-4 rounded border-gray-600 bg-gray-700 text-blue-600
            focus:ring-blue-500 focus:ring-offset-gray-900
            ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`}
        />
        <span className="text-sm font-medium text-gray-300">{label}</span>
      </label>
      {description && (
        <p className="text-xs text-gray-500 ml-6">{description}</p>
      )}
      {error && <p className="text-xs text-red-500 ml-6">{error}</p>}
    </div>
  );
}
