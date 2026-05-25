import { useState } from 'react';

interface ImageFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: string;
}

export function ImageField({
  label,
  value,
  onChange,
  placeholder = 'https://example.com/image.png',
  required,
  readOnly,
  error,
  description,
}: ImageFieldProps) {
  const [imageError, setImageError] = useState(false);

  const inputClasses = `w-full px-3 py-2 bg-gray-800 text-gray-200 text-sm rounded border
    ${error ? 'border-red-500' : 'border-gray-700'}
    focus:outline-none focus:ring-2 focus:ring-blue-500
    ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`;

  const handleUrlChange = (newValue: string) => {
    setImageError(false);
    onChange(newValue);
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-300">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {description && (
        <p className="text-xs text-gray-500">{description}</p>
      )}
      <input
        type="url"
        value={value || ''}
        onChange={(e) => handleUrlChange(e.target.value)}
        placeholder={placeholder}
        readOnly={readOnly}
        className={inputClasses}
      />
      {value && !imageError && (
        <div className="mt-2">
          <img
            src={value}
            alt={label}
            className="max-h-32 rounded border border-gray-700 bg-gray-900"
            onError={() => setImageError(true)}
          />
        </div>
      )}
      {value && imageError && (
        <p className="text-xs text-yellow-500">Unable to load image preview</p>
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
