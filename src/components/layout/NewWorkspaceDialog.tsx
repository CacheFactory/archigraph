import { templates } from '../../data/templates';
import { Dialog } from '../crud/Dialog';

interface NewWorkspaceDialogProps {
  onSelect: (schemaYaml: string) => void;
  onClose: () => void;
}

const iconColors: Record<string, string> = {
  'aws-webapp': 'bg-orange-700',
  'cli-tool': 'bg-green-700',
};

export function NewWorkspaceDialog({ onSelect, onClose }: NewWorkspaceDialogProps) {
  return (
    <Dialog title="New Workspace — Choose a Schema Template" onClose={onClose} maxWidth="lg">
      <div className="grid grid-cols-2 gap-3">
        {templates.map((t) => (
          <button
            key={t.id}
            onClick={() => onSelect(t.schemaYaml)}
            className="flex items-start gap-3 p-4 rounded-lg border border-gray-700 hover:border-blue-500 hover:bg-gray-800/60 transition-colors text-left"
          >
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white text-sm font-bold shrink-0 ${iconColors[t.icon] ?? 'bg-gray-700'}`}>
              {t.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-gray-100">{t.name}</div>
              <div className="text-xs text-gray-400 mt-0.5 line-clamp-2">{t.description}</div>
            </div>
          </button>
        ))}
      </div>

      <div className="mt-4 flex justify-end">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded transition-colors"
        >
          Cancel
        </button>
      </div>
    </Dialog>
  );
}
