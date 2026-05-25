import { useState } from 'react';
import { FolderOpen, FileText, Upload } from 'lucide-react';
import { useProjectStore } from '../../stores';

interface WelcomeScreenProps {
  onImportFromCode?: (dir: string) => void;
}

export function WelcomeScreen({ onImportFromCode }: WelcomeScreenProps) {
  const openFolder = useProjectStore((s) => s.openFolder);
  const openError = useProjectStore((s) => s.openError);
  const [loading, setLoading] = useState(false);

  const handleOpen = async () => {
    setLoading(true);
    await openFolder();
    setLoading(false);
  };

  const handleImport = async () => {
    const api = window.electronAPI;
    if (!api) return;
    const dir = await api.dialog.openDirectory();
    if (dir) onImportFromCode?.(dir);
  };

  return (
    <div className="h-full flex flex-col items-center justify-center bg-gray-950 text-gray-100 gap-8">
      <div className="flex items-center gap-3">
        <FileText className="w-10 h-10 text-blue-500" />
        <span className="text-3xl font-semibold">ArchiGraph</span>
      </div>

      <p className="text-gray-400 text-sm max-w-md text-center">
        Open a folder containing an <code className="text-gray-300">archigraph.yaml</code> file,
        or import from an existing codebase.
      </p>

      <div className="flex items-center gap-3">
        <button
          onClick={handleOpen}
          disabled={loading}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm font-medium"
        >
          <FolderOpen className="w-5 h-5" />
          {loading ? 'Opening...' : 'Open Folder'}
        </button>

        {onImportFromCode && (
          <button
            onClick={handleImport}
            className="flex items-center gap-2 px-6 py-3 bg-gray-800 text-gray-200 rounded-lg hover:bg-gray-700 border border-gray-700 transition-colors text-sm font-medium"
          >
            <Upload className="w-5 h-5" />
            Import from Code
          </button>
        )}
      </div>

      {openError && (
        <p className="text-red-400 text-sm max-w-md text-center">{openError}</p>
      )}
    </div>
  );
}
