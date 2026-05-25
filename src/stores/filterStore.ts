import { create } from 'zustand';
import { useDocumentStore } from './documentStore';
import { extractFilterOptions } from '../lib/graph/transform';

interface FilterState {
  // Enabled filters (what's visible)
  enabledLayers: Set<string>;
  enabledNodeKinds: Set<string>;
  enabledEdgeKinds: Set<string>;
  enabledTags: Set<string>;

  // Available options (from document)
  availableLayers: string[];
  availableNodeKinds: string[];
  availableEdgeKinds: string[];
  availableTags: string[];

  // Selected view
  selectedViewId: string | null;

  // Actions
  toggleLayer: (layer: string) => void;
  toggleNodeKind: (kind: string) => void;
  toggleEdgeKind: (kind: string) => void;
  toggleTag: (tag: string) => void;

  setAllLayers: (enabled: boolean) => void;
  setAllNodeKinds: (enabled: boolean) => void;
  setAllEdgeKinds: (enabled: boolean) => void;
  setAllTags: (enabled: boolean) => void;

  selectView: (viewId: string | null) => void;

  updateFromDocument: () => void;
  reset: () => void;
}

export const useFilterStore = create<FilterState>((set, get) => ({
  enabledLayers: new Set<string>(),
  enabledNodeKinds: new Set<string>(),
  enabledEdgeKinds: new Set<string>(),
  enabledTags: new Set<string>(),

  availableLayers: [],
  availableNodeKinds: [],
  availableEdgeKinds: [],
  availableTags: [],

  selectedViewId: null,

  toggleLayer: (layer: string) => {
    const { enabledLayers } = get();
    const newSet = new Set(enabledLayers);
    if (newSet.has(layer)) {
      newSet.delete(layer);
    } else {
      newSet.add(layer);
    }
    set({ enabledLayers: newSet });
  },

  toggleNodeKind: (kind: string) => {
    const { enabledNodeKinds } = get();
    const newSet = new Set(enabledNodeKinds);
    if (newSet.has(kind)) {
      newSet.delete(kind);
    } else {
      newSet.add(kind);
    }
    set({ enabledNodeKinds: newSet });
  },

  toggleEdgeKind: (kind: string) => {
    const { enabledEdgeKinds } = get();
    const newSet = new Set(enabledEdgeKinds);
    if (newSet.has(kind)) {
      newSet.delete(kind);
    } else {
      newSet.add(kind);
    }
    set({ enabledEdgeKinds: newSet });
  },

  toggleTag: (tag: string) => {
    const { enabledTags } = get();
    const newSet = new Set(enabledTags);
    if (newSet.has(tag)) {
      newSet.delete(tag);
    } else {
      newSet.add(tag);
    }
    set({ enabledTags: newSet });
  },

  setAllLayers: (enabled: boolean) => {
    const { availableLayers } = get();
    set({
      enabledLayers: enabled ? new Set(availableLayers) : new Set(),
    });
  },

  setAllNodeKinds: (enabled: boolean) => {
    const { availableNodeKinds } = get();
    set({
      enabledNodeKinds: enabled ? new Set(availableNodeKinds) : new Set(),
    });
  },

  setAllEdgeKinds: (enabled: boolean) => {
    const { availableEdgeKinds } = get();
    set({
      enabledEdgeKinds: enabled ? new Set(availableEdgeKinds) : new Set(),
    });
  },

  setAllTags: (enabled: boolean) => {
    const { availableTags } = get();
    set({
      enabledTags: enabled ? new Set(availableTags) : new Set(),
    });
  },

  selectView: (viewId: string | null) => {
    set({ selectedViewId: viewId });
  },

  updateFromDocument: () => {
    const document = useDocumentStore.getState().document;
    if (!document) {
      set({
        availableLayers: [],
        availableNodeKinds: [],
        availableEdgeKinds: [],
        availableTags: [],
        enabledLayers: new Set(),
        enabledNodeKinds: new Set(),
        enabledEdgeKinds: new Set(),
        enabledTags: new Set(),
      });
      return;
    }

    const options = extractFilterOptions(document.nodes, document.edges);

    set({
      availableLayers: options.layers,
      availableNodeKinds: options.nodeKinds,
      availableEdgeKinds: options.edgeKinds,
      availableTags: options.tags,
      // Enable all by default
      enabledLayers: new Set(options.layers),
      enabledNodeKinds: new Set(options.nodeKinds),
      enabledEdgeKinds: new Set(options.edgeKinds),
      enabledTags: new Set(options.tags),
    });
  },

  reset: () => {
    set({
      enabledLayers: new Set(),
      enabledNodeKinds: new Set(),
      enabledEdgeKinds: new Set(),
      enabledTags: new Set(),
      availableLayers: [],
      availableNodeKinds: [],
      availableEdgeKinds: [],
      availableTags: [],
      selectedViewId: null,
    });
  },
}));

// Subscribe to document changes and update filters
useDocumentStore.subscribe((state, prevState) => {
  if (state.document !== prevState.document) {
    useFilterStore.getState().updateFromDocument();
  }
});
