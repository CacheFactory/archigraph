import { create } from 'zustand';

type SelectionType = 'node' | 'edge' | null;

interface SelectionState {
  // Selection state
  selectedType: SelectionType;
  selectedNodeId: string | null;
  selectedNodeIds: string[];
  selectedEdgeIndex: number | null;
  searchQuery: string;

  // Actions
  selectNode: (nodeId: string) => void;
  toggleNode: (nodeId: string) => void;
  selectEdge: (edgeIndex: number) => void;
  clearSelection: () => void;
  setSearchQuery: (query: string) => void;
}

export const useSelectionStore = create<SelectionState>((set) => ({
  selectedType: null,
  selectedNodeId: null,
  selectedNodeIds: [],
  selectedEdgeIndex: null,
  searchQuery: '',

  selectNode: (nodeId: string) => {
    set({
      selectedType: 'node',
      selectedNodeId: nodeId,
      selectedNodeIds: [nodeId],
      selectedEdgeIndex: null,
    });
  },

  toggleNode: (nodeId: string) => {
    set((state) => {
      const current = state.selectedType === 'node' ? state.selectedNodeIds : [];
      const index = current.indexOf(nodeId);
      let next: string[];
      if (index >= 0) {
        next = current.filter((id) => id !== nodeId);
      } else {
        next = [...current, nodeId];
      }
      if (next.length === 0) {
        return {
          selectedType: null,
          selectedNodeId: null,
          selectedNodeIds: [],
          selectedEdgeIndex: null,
        };
      }
      return {
        selectedType: 'node',
        selectedNodeId: next[next.length - 1],
        selectedNodeIds: next,
        selectedEdgeIndex: null,
      };
    });
  },

  selectEdge: (edgeIndex: number) => {
    set({
      selectedType: 'edge',
      selectedNodeId: null,
      selectedNodeIds: [],
      selectedEdgeIndex: edgeIndex,
    });
  },

  clearSelection: () => {
    set({
      selectedType: null,
      selectedNodeId: null,
      selectedNodeIds: [],
      selectedEdgeIndex: null,
    });
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },
}));
