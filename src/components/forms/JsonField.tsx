import { useState, useEffect } from 'react';

interface JsonFieldProps {
  label: string;
  value: unknown;
  onChange: (value: unknown) => void;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: string;
}

export function JsonField({
  label,
  value,
  onChange,
  required,
  readOnly,
  error: externalError,
  description,
}: JsonFieldProps) {
  const [text, setText] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);

  // Sync text with value
  useEffect(() => {
    try {
      setText(value ? JSON.stringify(value, null, 2) : '');
    } catch {
      setText('');
    }
  }, [value]);

  const handleChange = (newText: string) => {
    setText(newText);

    if (!newText.trim()) {
      setParseError(null);
      onChange(undefined);
      return;
    }

    try {
      const parsed = JSON.parse(newText);
      setParseError(null);
      onChange(parsed);
    } catch (e) {
      setParseError('Invalid JSON');
    }
  };

  const error = externalError || parseError;

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-300">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {description && (
        <p className="text-xs text-gray-500">{description}</p>
      )}
      <textarea
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        readOnly={readOnly}
        rows={6}
        className={`w-full px-3 py-2 bg-gray-800 text-gray-200 text-sm font-mono rounded border
          ${error ? 'border-red-500' : 'border-gray-700'}
          focus:outline-none focus:ring-2 focus:ring-blue-500
          ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`}
        placeholder="{}"
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
