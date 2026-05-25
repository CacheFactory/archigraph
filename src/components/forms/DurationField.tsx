interface DurationFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: string;
}

// Common duration presets
const DURATION_PRESETS = [
  { value: '30s', label: '30 seconds' },
  { value: '1m', label: '1 minute' },
  { value: '5m', label: '5 minutes' },
  { value: '15m', label: '15 minutes' },
  { value: '30m', label: '30 minutes' },
  { value: '1h', label: '1 hour' },
  { value: '6h', label: '6 hours' },
  { value: '12h', label: '12 hours' },
  { value: '24h', label: '24 hours' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
];

export function DurationField({
  label,
  value,
  onChange,
  required,
  readOnly,
  error,
  description,
}: DurationFieldProps) {
  const inputClasses = `flex-1 px-3 py-2 bg-gray-800 text-gray-200 text-sm rounded-l border
    ${error ? 'border-red-500' : 'border-gray-700'}
    focus:outline-none focus:ring-2 focus:ring-blue-500
    ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`;

  const selectClasses = `px-2 py-2 bg-gray-700 text-gray-300 text-sm rounded-r border border-l-0 border-gray-700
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
      <div className="flex">
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g., 30s, 5m, 1h, 7d"
          readOnly={readOnly}
          className={inputClasses}
        />
        <select
          value=""
          onChange={(e) => {
            if (e.target.value) {
              onChange(e.target.value);
            }
          }}
          disabled={readOnly}
          className={selectClasses}
        >
          <option value="">Presets</option>
          {DURATION_PRESETS.map((preset) => (
            <option key={preset.value} value={preset.value}>
              {preset.label}
            </option>
          ))}
        </select>
      </div>
      <p className="text-xs text-gray-500">
        Format: number + unit (s=seconds, m=minutes, h=hours, d=days)
      </p>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
