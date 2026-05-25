interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: string;
}

export function ColorField({
  label,
  value,
  onChange,
  required,
  readOnly,
  error,
  description,
}: ColorFieldProps) {
  const textClasses = `flex-1 px-3 py-2 bg-gray-800 text-gray-200 text-sm rounded-r border border-l-0
    ${error ? 'border-red-500' : 'border-gray-700'}
    focus:outline-none focus:ring-2 focus:ring-blue-500
    ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`;

  // Ensure value is a valid hex color for the color picker
  const colorValue = value && /^#[0-9A-Fa-f]{6}$/.test(value) ? value : '#666666';

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-300">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {description && (
        <p className="text-xs text-gray-500">{description}</p>
      )}
      <div className="flex">
        <input
          type="color"
          value={colorValue}
          onChange={(e) => onChange(e.target.value)}
          disabled={readOnly}
          className={`w-12 h-10 rounded-l border border-gray-700 bg-gray-800 cursor-pointer
            ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`}
        />
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#000000"
          readOnly={readOnly}
          className={textClasses}
          pattern="^#[0-9A-Fa-f]{6}$"
        />
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
