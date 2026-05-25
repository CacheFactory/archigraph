interface CodeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: string;
  language?: string;
  rows?: number;
}

export function CodeField({
  label,
  value,
  onChange,
  placeholder,
  required,
  readOnly,
  error,
  description,
  language,
  rows = 8,
}: CodeFieldProps) {
  const textareaClasses = `w-full px-3 py-2 bg-gray-900 text-gray-200 text-sm rounded border
    font-mono leading-relaxed
    ${error ? 'border-red-500' : 'border-gray-700'}
    focus:outline-none focus:ring-2 focus:ring-blue-500
    ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-300">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
        {language && (
          <span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded">
            {language}
          </span>
        )}
      </div>
      {description && (
        <p className="text-xs text-gray-500">{description}</p>
      )}
      <textarea
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        readOnly={readOnly}
        rows={rows}
        className={textareaClasses}
        spellCheck={false}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
