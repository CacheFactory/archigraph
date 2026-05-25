import { create } from 'zustand';
import * as yaml from 'js-yaml';
import { settingsRegistry } from '../data/settingsRegistry';

interface SettingsState {
  values: Record<string, unknown>;
  loaded: boolean;
  projectDir: string | null;

  loadSettings: (dir: string) => Promise<void>;
  getSetting: (name: string) => unknown;
  setSetting: (name: string, value: unknown) => string | null; // returns error or null
  saveSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  values: {},
  loaded: false,
  projectDir: null,

  loadSettings: async (dir: string) => {
    const api = window.electronAPI;
    if (!api) return;

    const settingsPath = `${dir}/settings.yaml`;
    let values: Record<string, unknown> = {};

    if (await api.fs.exists(settingsPath)) {
      try {
        const content = await api.fs.readFile(settingsPath);
        const parsed = yaml.load(content);
        if (parsed && typeof parsed === 'object') {
          values = parsed as Record<string, unknown>;
        }
      } catch {
        // Invalid YAML — start with empty values
      }
    }

    set({ values, loaded: true, projectDir: dir });
  },

  getSetting: (name: string) => {
    const { values } = get();
    if (name in values) return values[name];
    const def = settingsRegistry.find((s) => s.name === name);
    return def?.defaultValue;
  },

  setSetting: (name: string, value: unknown) => {
    const def = settingsRegistry.find((s) => s.name === name);
    if (def?.validation) {
      const regex = new RegExp(def.validation);
      if (typeof value === 'string' && !regex.test(value)) {
        return `Value must match pattern: ${def.validation}`;
      }
    }
    set((state) => ({ values: { ...state.values, [name]: value } }));
    return null;
  },

  saveSettings: async () => {
    const { values, projectDir } = get();
    const api = window.electronAPI;
    if (!api || !projectDir) return;

    const yamlStr = yaml.dump(values, { lineWidth: -1 });
    await api.fs.writeFile(`${projectDir}/settings.yaml`, yamlStr);
  },
}));
