interface DateFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: string;
  includeTime?: boolean;
}

export function DateField({
  label,
  value,
  onChange,
  required,
  readOnly,
  error,
  description,
  includeTime = false,
}: DateFieldProps) {
  const inputClasses = `w-full px-3 py-2 bg-gray-800 text-gray-200 text-sm rounded border
    ${error ? 'border-red-500' : 'border-gray-700'}
    focus:outline-none focus:ring-2 focus:ring-blue-500
    ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`;

  // Format value for input (expects YYYY-MM-DD or YYYY-MM-DDTHH:MM)
  const formatForInput = (val: string): string => {
    if (!val) return '';
    try {
      const date = new Date(val);
      if (isNaN(date.getTime())) return val;

      if (includeTime) {
        return date.toISOString().slice(0, 16); // YYYY-MM-DDTHH:MM
      }
      return date.toISOString().slice(0, 10); // YYYY-MM-DD
    } catch {
      return val;
    }
  };

  // Format value for storage (ISO string)
  const formatForStorage = (val: string): string => {
    if (!val) return '';
    try {
      const date = new Date(val);
      if (isNaN(date.getTime())) return val;
      return date.toISOString();
    } catch {
      return val;
    }
  };

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-300">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {description && (
        <p className="text-xs text-gray-500">{description}</p>
      )}
      <input
        type={includeTime ? 'datetime-local' : 'date'}
        value={formatForInput(value)}
        onChange={(e) => onChange(formatForStorage(e.target.value))}
        readOnly={readOnly}
        className={inputClasses}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
