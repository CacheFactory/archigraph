import { useState, useEffect } from 'react';
import { Dialog } from '../crud/Dialog';
import { settingsRegistry } from '../../data/settingsRegistry';
import { useSettingsStore } from '../../stores';

interface SettingsDialogProps {
  onClose: () => void;
}

export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const getSetting = useSettingsStore((s) => s.getSetting);
  const setSetting = useSettingsStore((s) => s.setSetting);
  const saveSettings = useSettingsStore((s) => s.saveSettings);

  // Local draft values and validation errors
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const initial: Record<string, unknown> = {};
    for (const def of settingsRegistry) {
      initial[def.name] = getSetting(def.name);
    }
    setDraft(initial);
  }, [getSetting]);

  const handleChange = (name: string, value: unknown) => {
    const newDraft = { ...draft, [name]: value };

    // When aiProvider changes, auto-switch aiModel to the first model for that provider
    if (name === 'aiProvider') {
      const modelDef = settingsRegistry.find((d) => d.name === 'aiModel');
      if (modelDef?.options) {
        const firstMatch = modelDef.options.find((o) => o.provider === value);
        if (firstMatch) {
          newDraft['aiModel'] = firstMatch.value;
        }
      }
    }

    setDraft(newDraft);
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const handleSave = async () => {
    const newErrors: Record<string, string> = {};

    for (const def of settingsRegistry) {
      if (def.validation && typeof draft[def.name] === 'string') {
        const regex = new RegExp(def.validation);
        if (!regex.test(draft[def.name] as string)) {
          newErrors[def.name] = `Must match pattern: ${def.validation}`;
        }
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    for (const def of settingsRegistry) {
      setSetting(def.name, draft[def.name]);
    }
    await saveSettings();
    onClose();
  };

  const currentProvider = (draft['aiProvider'] as string) || 'anthropic';

  // Filter settings based on visibleWhen
  const visibleSettings = settingsRegistry.filter((def) => {
    if (!def.visibleWhen) return true;
    const actual = draft[def.visibleWhen.setting];
    const expected = def.visibleWhen.value;
    return String(actual) === expected;
  });

  return (
    <Dialog
      title="Settings"
      onClose={onClose}
      maxWidth="lg"
      footer={
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-300 hover:text-gray-100 hover:bg-gray-800 rounded transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Save
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {visibleSettings.map((def) => (
          <div key={def.name}>
            <label className="block text-sm font-medium text-gray-200 mb-1">
              {def.label}
            </label>
            {def.description && (
              <p className="text-xs text-gray-400 mb-2">{def.description}</p>
            )}
            {def.type === 'text' && (
              <textarea
                value={(draft[def.name] as string) ?? ''}
                onChange={(e) => handleChange(def.name, e.target.value)}
                rows={5}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:border-blue-500 resize-y"
              />
            )}
            {def.type === 'string' && (
              <input
                type="text"
                value={(draft[def.name] as string) ?? ''}
                onChange={(e) => handleChange(def.name, e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:border-blue-500"
              />
            )}
            {def.type === 'password' && (
              <input
                type="password"
                value={(draft[def.name] as string) ?? ''}
                onChange={(e) => handleChange(def.name, e.target.value)}
                placeholder="••••••••"
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:border-blue-500"
              />
            )}
            {def.type === 'select' && def.options && (
              <select
                value={(draft[def.name] as string) ?? ''}
                onChange={(e) => handleChange(def.name, e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:border-blue-500"
              >
                {def.options
                  .filter((opt) => {
                    // For the model selector, only show models for the current provider
                    if (def.name === 'aiModel' && opt.provider) {
                      return opt.provider === currentProvider;
                    }
                    return true;
                  })
                  .map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
              </select>
            )}
            {def.type === 'number' && (
              <input
                type="number"
                value={(draft[def.name] as number) ?? 0}
                onChange={(e) => handleChange(def.name, Number(e.target.value))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:border-blue-500"
              />
            )}
            {def.type === 'boolean' && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!draft[def.name]}
                  onChange={(e) => handleChange(def.name, e.target.checked)}
                  className="rounded border-gray-700 bg-gray-800 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-300">Enabled</span>
              </label>
            )}
            {errors[def.name] && (
              <p className="text-xs text-red-400 mt-1">{errors[def.name]}</p>
            )}
          </div>
        ))}
      </div>
    </Dialog>
  );
}
