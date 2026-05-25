interface ReferenceFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: string;
  allowCustom?: boolean;
}

export function ReferenceField({
  label,
  value,
  onChange,
  options,
  placeholder = 'Select or type...',
  required,
  readOnly,
  error,
  description,
  allowCustom = true,
}: ReferenceFieldProps) {
  const inputClasses = `w-full px-3 py-2 bg-gray-800 text-gray-200 text-sm rounded border
    ${error ? 'border-red-500' : 'border-gray-700'}
    focus:outline-none focus:ring-2 focus:ring-blue-500
    ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`;

  // Check if current value exists in options
  const isKnownRef = options.some((opt) => opt.value === value);
  const matchingOption = options.find((opt) => opt.value === value);

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-300">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {description && (
        <p className="text-xs text-gray-500">{description}</p>
      )}
      {allowCustom ? (
        <>
          <input
            type="text"
            list={`${label}-datalist`}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            readOnly={readOnly}
            className={inputClasses}
          />
          <datalist id={`${label}-datalist`}>
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </datalist>
        </>
      ) : (
        <select
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          disabled={readOnly}
          className={inputClasses}
        >
          <option value="">{placeholder}</option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      )}
      {value && (
        <p className="text-xs text-gray-500">
          {isKnownRef ? (
            <span className="text-green-500">→ {matchingOption?.label || value}</span>
          ) : (
            <span className="text-yellow-500">Custom reference: {value}</span>
          )}
        </p>
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
