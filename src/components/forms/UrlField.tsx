interface UrlFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: string;
}

export function UrlField({
  label,
  value,
  onChange,
  placeholder = 'https://example.com',
  required,
  readOnly,
  error,
  description,
}: UrlFieldProps) {
  const inputClasses = `flex-1 px-3 py-2 bg-gray-800 text-gray-200 text-sm rounded-l border
    ${error ? 'border-red-500' : 'border-gray-700'}
    focus:outline-none focus:ring-2 focus:ring-blue-500
    ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`;

  const isValidUrl = value && /^https?:\/\/.+/.test(value);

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
          type="url"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
          className={inputClasses}
        />
        {isValidUrl && (
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 bg-gray-700 text-gray-300 text-sm rounded-r border border-l-0 border-gray-700 hover:bg-gray-600 transition-colors"
            title="Open in new tab"
          >
            ↗
          </a>
        )}
        {!isValidUrl && value && (
          <span className="px-3 py-2 bg-gray-800 text-gray-500 text-sm rounded-r border border-l-0 border-gray-700">
            ↗
          </span>
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
