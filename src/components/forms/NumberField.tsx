interface NumberFieldProps {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: string;
  min?: number;
  max?: number;
  step?: number;
}

export function NumberField({
  label,
  value,
  onChange,
  placeholder,
  required,
  readOnly,
  error,
  description,
  min,
  max,
  step,
}: NumberFieldProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '') {
      onChange(undefined);
    } else {
      const num = parseFloat(val);
      if (!isNaN(num)) {
        onChange(num);
      }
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
        type="number"
        value={value ?? ''}
        onChange={handleChange}
        placeholder={placeholder}
        readOnly={readOnly}
        min={min}
        max={max}
        step={step}
        className={`w-full px-3 py-2 bg-gray-800 text-gray-200 text-sm rounded border
          ${error ? 'border-red-500' : 'border-gray-700'}
          focus:outline-none focus:ring-2 focus:ring-blue-500
          ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
