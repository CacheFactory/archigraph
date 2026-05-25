interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: string;
  multiline?: boolean;
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  required,
  readOnly,
  error,
  description,
  multiline,
}: TextFieldProps) {
  const inputClasses = `w-full px-3 py-2 bg-gray-800 text-gray-200 text-sm rounded border
    ${error ? 'border-red-500' : 'border-gray-700'}
    focus:outline-none focus:ring-2 focus:ring-blue-500
    ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`;

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-300">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {description && (
        <p className="text-xs text-gray-500">{description}</p>
      )}
      {multiline ? (
        <textarea
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
          rows={4}
          className={inputClasses}
        />
      ) : (
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
          className={inputClasses}
        />
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
