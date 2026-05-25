import { useState } from 'react';
import { X } from 'lucide-react';

interface AddItemDialogProps {
  title: string;
  placeholder: string;
  existingIds: string[];
  onAdd: (id: string) => void;
  onClose: () => void;
  /** Optional validator for the ID pattern */
  validateId?: (id: string) => string | null;
}

const DEFAULT_ID_PATTERN = /^[a-z][a-z0-9._-]*$/;

export function AddItemDialog({ title, placeholder, existingIds, onAdd, onClose, validateId }: AddItemDialogProps) {
  const [value, setValue] = useState('');

  const normalizedValue = value.trim().toLowerCase().replace(/\s+/g, '_');
  const defaultError = normalizedValue && !DEFAULT_ID_PATTERN.test(normalizedValue)
    ? 'ID must start with a letter and contain only lowercase letters, numbers, dots, hyphens, and underscores'
    : null;
  const duplicateError = existingIds.includes(normalizedValue) ? 'This ID already exists' : null;
  const customError = validateId ? validateId(normalizedValue) : null;
  const error = duplicateError || defaultError || customError;

  const handleSubmit = () => {
    if (!normalizedValue || error) return;
    onAdd(normalizedValue);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-5 w-96 mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-gray-200">{title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300">
            <X className="w-4 h-4" />
          </button>
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder={placeholder}
          className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500 mb-1"
          autoFocus
        />
        {normalizedValue && normalizedValue !== value.trim() && (
          <p className="text-xs text-gray-500 mb-1">Will be saved as: {normalizedValue}</p>
        )}
        {error && <p className="text-xs text-red-400 mb-2">{error}</p>}
        <div className="flex justify-end gap-2 mt-3">
          <button onClick={onClose} className="px-3 py-1.5 text-sm text-gray-400 hover:text-gray-200">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!normalizedValue || !!error}
            className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
