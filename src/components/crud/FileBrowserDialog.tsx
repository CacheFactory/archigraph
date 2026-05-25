import { useState, useRef, useEffect } from 'react';
import { Dialog } from './Dialog';
import {
  Upload,
  FileText,
  Settings,
  Trash2,
  Clock,
  FolderOpen,
  LayoutTemplate,
  Cloud,
  Terminal,
} from 'lucide-react';
import { templates, type Template } from '../../data/templates';

interface RecentFile {
  name: string;
  path: string;
  type: 'data' | 'schema';
  lastOpened: number;
}

interface FileBrowserDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadData: (content: string, fileName: string) => void;
  onLoadSchema: (content: string, fileName: string) => void;
  onLoadTemplate: (schemaYaml: string, dataYaml: string, templateName: string) => void;
  onViewSchema: () => void;
  currentFileName?: string;
  currentSchemaName?: string;
}

const RECENT_FILES_KEY = 'archigraph-recent-files';
const MAX_RECENT_FILES = 10;

function getRecentFiles(): RecentFile[] {
  try {
    const stored = localStorage.getItem(RECENT_FILES_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveRecentFile(file: Omit<RecentFile, 'lastOpened'>): void {
  try {
    const files = getRecentFiles();
    const filtered = files.filter((f) => f.path !== file.path);
    const updated = [
      { ...file, lastOpened: Date.now() },
      ...filtered,
    ].slice(0, MAX_RECENT_FILES);
    localStorage.setItem(RECENT_FILES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore localStorage errors
  }
}

function clearRecentFiles(): void {
  try {
    localStorage.removeItem(RECENT_FILES_KEY);
  } catch {
    // Ignore
  }
}

function getTemplateIcon(icon: Template['icon']) {
  switch (icon) {
    case 'aws-webapp':
      return <Cloud className="w-6 h-6 text-orange-400" />;
    case 'cli-tool':
      return <Terminal className="w-6 h-6 text-green-400" />;
    default:
      return <LayoutTemplate className="w-6 h-6 text-gray-400" />;
  }
}

function getTemplateColor(icon: Template['icon']) {
  switch (icon) {
    case 'aws-webapp':
      return 'bg-orange-500/10';
    case 'cli-tool':
      return 'bg-green-500/10';
    default:
      return 'bg-gray-500/10';
  }
}

export function FileBrowserDialog({
  isOpen,
  onClose,
  onLoadData,
  onLoadSchema,
  onLoadTemplate,
  onViewSchema,
  currentFileName,
  currentSchemaName,
}: FileBrowserDialogProps) {
  const [recentFiles, setRecentFiles] = useState<RecentFile[]>([]);
  const [activeTab, setActiveTab] = useState<'templates' | 'load' | 'recent'>('templates');
  const dataInputRef = useRef<HTMLInputElement>(null);
  const schemaInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setRecentFiles(getRecentFiles());
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleDataFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        saveRecentFile({ name: file.name, path: file.name, type: 'data' });
        onLoadData(content, file.name);
        onClose();
      };
      reader.readAsText(file);
    }
    event.target.value = '';
  };

  const handleSchemaFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        saveRecentFile({ name: file.name, path: file.name, type: 'schema' });
        onLoadSchema(content, file.name);
        onClose();
      };
      reader.readAsText(file);
    }
    event.target.value = '';
  };

  const handleTemplateSelect = (template: Template) => {
    onLoadTemplate(template.schemaYaml, template.dataYaml, template.name);
    onClose();
  };

  const handleRecentFileClick = (file: RecentFile) => {
    if (file.type === 'schema') {
      schemaInputRef.current?.click();
    } else {
      dataInputRef.current?.click();
    }
  };

  const handleClearRecent = () => {
    clearRecentFiles();
    setRecentFiles([]);
  };

  const formatDate = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  return (
    <Dialog onClose={onClose} title="File Browser" maxWidth="lg">
      {/* Hidden file inputs */}
      <input
        ref={dataInputRef}
        type="file"
        accept=".yaml,.yml"
        onChange={handleDataFileSelect}
        className="hidden"
      />
      <input
        ref={schemaInputRef}
        type="file"
        accept=".yaml,.yml"
        onChange={handleSchemaFileSelect}
        className="hidden"
      />

      <div className="space-y-4">
        {/* Current Files Info */}
        <div className="bg-gray-800 rounded-lg p-4 space-y-2">
          <h3 className="text-sm font-medium text-gray-300">Current Files</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2 text-sm">
              <FileText className="w-4 h-4 text-blue-400" />
              <span className="text-gray-400">Data:</span>
              <span className="text-gray-200 truncate">
                {currentFileName || 'Default Document'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Settings className="w-4 h-4 text-purple-400" />
              <span className="text-gray-400">Schema:</span>
              <span className="text-gray-200 truncate">
                {currentSchemaName || 'Default Schema'}
              </span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-700">
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-4 py-2 text-sm font-medium flex items-center gap-2 ${
              activeTab === 'templates'
                ? 'text-blue-400 border-b-2 border-blue-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            <LayoutTemplate className="w-4 h-4" />
            Templates
          </button>
          <button
            onClick={() => setActiveTab('load')}
            className={`px-4 py-2 text-sm font-medium ${
              activeTab === 'load'
                ? 'text-blue-400 border-b-2 border-blue-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            Load Files
          </button>
          <button
            onClick={() => setActiveTab('recent')}
            className={`px-4 py-2 text-sm font-medium ${
              activeTab === 'recent'
                ? 'text-blue-400 border-b-2 border-blue-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            Recent
          </button>
        </div>

        {/* Templates Tab */}
        {activeTab === 'templates' && (
          <div className="space-y-3">
            <p className="text-xs text-gray-500">
              Choose a template to start with a pre-configured schema and sample data
            </p>
            <div className="grid grid-cols-2 gap-3">
              {templates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => handleTemplateSelect(template)}
                  className="flex items-start gap-3 p-4 bg-gray-800 hover:bg-gray-750 border border-gray-700 hover:border-gray-600 rounded-lg transition-colors text-left"
                >
                  <div className={`p-2 ${getTemplateColor(template.icon)} rounded-lg`}>
                    {getTemplateIcon(template.icon)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-gray-200">
                      {template.name}
                    </h4>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                      {template.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Load Files Tab */}
        {activeTab === 'load' && (
          <div className="space-y-4">
            {/* Load Data Document */}
            <div className="border border-gray-700 rounded-lg p-4 hover:border-gray-600 transition-colors">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-500/10 rounded-lg">
                  <FileText className="w-6 h-6 text-blue-400" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-gray-200">
                    Load Data Document
                  </h4>
                  <p className="text-xs text-gray-500 mt-1">
                    Load an ArchiGraph YAML file containing nodes, edges, and views
                  </p>
                  <button
                    onClick={() => dataInputRef.current?.click()}
                    className="mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Choose File
                  </button>
                </div>
              </div>
            </div>

            {/* Load Schema */}
            <div className="border border-gray-700 rounded-lg p-4 hover:border-gray-600 transition-colors">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-purple-500/10 rounded-lg">
                  <Settings className="w-6 h-6 text-purple-400" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-gray-200">
                    Load Schema File
                  </h4>
                  <p className="text-xs text-gray-500 mt-1">
                    Load a separate schema YAML defining layers, kinds, fields, and
                    connection rules
                  </p>
                  <button
                    onClick={() => schemaInputRef.current?.click()}
                    className="mt-3 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Choose Schema
                  </button>
                </div>
              </div>
            </div>

            {/* View/Edit Schema */}
            <div className="border border-gray-700 rounded-lg p-4 hover:border-gray-600 transition-colors">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-green-500/10 rounded-lg">
                  <FolderOpen className="w-6 h-6 text-green-400" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-gray-200">
                    View/Edit Schema
                  </h4>
                  <p className="text-xs text-gray-500 mt-1">
                    Open the schema editor to view or modify the current schema
                    configuration
                  </p>
                  <button
                    onClick={() => {
                      onViewSchema();
                      onClose();
                    }}
                    className="mt-3 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded flex items-center gap-2"
                  >
                    <Settings className="w-4 h-4" />
                    Open Schema Editor
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Files Tab */}
        {activeTab === 'recent' && (
          <div className="space-y-2">
            {recentFiles.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No recent files</p>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs text-gray-500">
                    Click to re-open (you'll need to select the file again)
                  </span>
                  <button
                    onClick={handleClearRecent}
                    className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear All
                  </button>
                </div>
                {recentFiles.map((file, index) => (
                  <button
                    key={index}
                    onClick={() => handleRecentFileClick(file)}
                    className="w-full flex items-center gap-3 p-3 bg-gray-800 hover:bg-gray-750 rounded-lg transition-colors text-left"
                  >
                    {file.type === 'schema' ? (
                      <Settings className="w-4 h-4 text-purple-400" />
                    ) : (
                      <FileText className="w-4 h-4 text-blue-400" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-200 truncate">{file.name}</p>
                      <p className="text-xs text-gray-500">
                        {file.type === 'schema' ? 'Schema' : 'Data'} •{' '}
                        {formatDate(file.lastOpened)}
                      </p>
                    </div>
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-700">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm text-gray-400 hover:text-gray-300"
        >
          Close
        </button>
      </div>
    </Dialog>
  );
}
