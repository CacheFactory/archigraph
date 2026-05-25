import { create } from 'zustand';
import { useDocumentStore } from './documentStore';
import { useSchemaStore } from './schemaStore';
import { useSelectionStore } from './selectionStore';
import { useSettingsStore } from './settingsStore';
import { useAgentsStore } from './agentsStore';
import { isNodeImplementable } from '../lib/schema/implementable';
import { generateWorkspaceAgentsMd } from '../lib/workspace/claudeMd';
import type { Node } from '../types/archigraph';

// Track active file watcher cleanup function
let unwatchCleanup: (() => void) | null = null;
// Track when we last saved to ignore our own writes
let lastSaveTime = 0;

interface ProjectState {
  projectDir: string | null;
  loaded: boolean;
  openError: string | null;
  openSchemaEditorOnLoad: boolean;

  openProject: (dir: string) => Promise<void>;
  openFolder: () => Promise<boolean>;
  createWorkspace: (dir: string, schemaYaml: string) => Promise<void>;
  saveDocument: () => Promise<void>;
  getNodeWorkspaceDir: (node: Node) => string | null;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projectDir: null,
  loaded: false,
  openError: null,
  openSchemaEditorOnLoad: false,

  openProject: async (dir: string) => {
    const api = window.electronAPI;
    if (!api) return;

    // Stop any existing file watcher
    if (unwatchCleanup) {
      unwatchCleanup();
      unwatchCleanup = null;
    }

    const schemaPath = `${dir}/schema.yaml`;
    const docPath = `${dir}/archigraph.yaml`;

    // Load schema if it exists
    if (await api.fs.exists(schemaPath)) {
      const schemaYaml = await api.fs.readFile(schemaPath);
      useSchemaStore.getState().loadSchema(schemaYaml);
    }

    // Load document
    if (await api.fs.exists(docPath)) {
      const docYaml = await api.fs.readFile(docPath);
      useDocumentStore.getState().loadYaml(docYaml);
    }

    await useSettingsStore.getState().loadSettings(dir);

    // Load agent workflows
    await useAgentsStore.getState().loadWorkflows(dir);

    set({ projectDir: dir, loaded: true, openError: null });

    // Start watching archigraph.yaml for external changes
    if (api.fs.watch) {
      const watchId = `archigraph-${Date.now()}`;
      let debounceTimer: ReturnType<typeof setTimeout> | null = null;

      const removeListener = api.fs.onChange(watchId, () => {
        // Skip if we just saved (debounce our own writes)
        if (Date.now() - lastSaveTime < 1500) return;

        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
          try {
            const freshYaml = await api.fs.readFile(docPath);
            const currentYaml = useDocumentStore.getState().getYaml();
            if (freshYaml !== currentYaml) {
              useDocumentStore.getState().loadYaml(freshYaml);
              useDocumentStore.getState().setDirty(false);
            }
          } catch {
            // File may be mid-write or deleted; ignore
          }
        }, 300);
      });

      api.fs.watch({ filePath: docPath, id: watchId });

      unwatchCleanup = () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        removeListener();
        api.fs.unwatch(watchId);
      };
    }
  },

  openFolder: async () => {
    const api = window.electronAPI;
    if (!api) return false;

    const dir = await api.dialog.openDirectory();
    if (!dir) return false;

    const docPath = `${dir}/archigraph.yaml`;
    const docExists = await api.fs.exists(docPath);

    if (!docExists) {
      set({ openError: `No archigraph.yaml found in ${dir}` });
      return false;
    }

    // Reset state before loading new project
    useDocumentStore.getState().reset();
    useSchemaStore.getState().loadDefaultSchema();
    useSelectionStore.getState().clearSelection();

    await get().openProject(dir);
    return true;
  },

  createWorkspace: async (dir: string, schemaYaml: string) => {
    const api = window.electronAPI;
    if (!api) return;

    await api.fs.writeFile(`${dir}/schema.yaml`, schemaYaml);

    const blankDoc = 'archigraph: "0.3"\n\nmeta:\n  system: "New System"\n  description: ""\n\nnodes: []\nedges: []\nviews: []\nrules: []\n';
    await api.fs.writeFile(`${dir}/archigraph.yaml`, blankDoc);

    await api.fs.writeFile(`${dir}/CLAUDE.md`, generateWorkspaceAgentsMd());

    useDocumentStore.getState().reset();
    useSchemaStore.getState().loadDefaultSchema();
    useSelectionStore.getState().clearSelection();

    set({ openSchemaEditorOnLoad: true });
    await get().openProject(dir);
  },

  saveDocument: async () => {
    const { projectDir } = get();
    const api = window.electronAPI;
    if (!api || !projectDir) return;

    const yamlStr = useDocumentStore.getState().getYaml();
    if (!yamlStr) return;

    lastSaveTime = Date.now();
    await api.fs.writeFile(`${projectDir}/archigraph.yaml`, yamlStr);
    useDocumentStore.getState().setDirty(false);
  },

  getNodeWorkspaceDir: (node: Node) => {
    const { projectDir } = get();
    if (!projectDir) return null;

    // Locator-based logic: nodes with locators are code references
    if (node.locator) {
      // For repo nodes: use locator.path directly
      if (node.type === 'repo' && node.locator.path) {
        return `${projectDir}/${node.locator.path}`;
      }

      // For function nodes: find parent repo by matching locator.uri
      if (node.type === 'function' && node.locator.uri) {
        const doc = useDocumentStore.getState().document;
        if (!doc) return null;

        const repoNode = doc.nodes.find(
          (n) => n.locator?.uri === node.locator!.uri && n.type === 'repo' && n.locator?.path
        );
        if (repoNode?.locator?.path) {
          return `${projectDir}/${repoNode.locator.path}`;
        }
      }

      return null;
    }

    // Implementable nodes get a folder based on their ID
    const schema = useSchemaStore.getState().schema;
    if (isNodeImplementable(node, schema)) {
      return `${projectDir}/implementations/${node.id}`;
    }

    return null;
  },

}));
