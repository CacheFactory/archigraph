import { useState } from 'react';

interface MarkdownFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: string;
  description?: string;
  rows?: number;
}

export function MarkdownField({
  label,
  value,
  onChange,
  placeholder = 'Write markdown here...',
  required,
  readOnly,
  error,
  description,
  rows = 6,
}: MarkdownFieldProps) {
  const [showPreview, setShowPreview] = useState(false);

  const textareaClasses = `w-full px-3 py-2 bg-gray-800 text-gray-200 text-sm rounded border
    font-mono leading-relaxed
    ${error ? 'border-red-500' : 'border-gray-700'}
    focus:outline-none focus:ring-2 focus:ring-blue-500
    ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`;

  // Simple markdown-to-HTML conversion for preview
  const renderMarkdown = (text: string): string => {
    if (!text) return '';

    return text
      // Headers
      .replace(/^### (.+)$/gm, '<h3 class="text-base font-semibold mt-3 mb-1">$1</h3>')
      .replace(/^## (.+)$/gm, '<h2 class="text-lg font-semibold mt-4 mb-2">$1</h2>')
      .replace(/^# (.+)$/gm, '<h1 class="text-xl font-bold mt-4 mb-2">$1</h1>')
      // Bold and italic
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      // Code
      .replace(/`([^`]+)`/g, '<code class="bg-gray-700 px-1 rounded text-sm">$1</code>')
      // Links
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-blue-400 hover:underline" target="_blank" rel="noopener">$1</a>')
      // Line breaks
      .replace(/\n/g, '<br />');
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-300">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
        <button
          type="button"
          onClick={() => setShowPreview(!showPreview)}
          className="text-xs text-gray-400 hover:text-gray-200 transition-colors"
        >
          {showPreview ? 'Edit' : 'Preview'}
        </button>
      </div>
      {description && (
        <p className="text-xs text-gray-500">{description}</p>
      )}
      {showPreview ? (
        <div
          className="w-full px-3 py-2 bg-gray-800 text-gray-200 text-sm rounded border border-gray-700 min-h-[100px] prose prose-invert prose-sm max-w-none"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(value || '') }}
        />
      ) : (
        <textarea
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
          rows={rows}
          className={textareaClasses}
        />
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
