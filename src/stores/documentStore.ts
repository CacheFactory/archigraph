import { create } from 'zustand';
import type { ArchiGraphDocument, Node, Edge, View, Rule } from '../types/archigraph';
import { parseYaml, serializeYaml, validateDocument } from '../lib/yaml/parser';
import { generateUid } from '../lib/uid';

interface DocumentState {
  // Document data
  document: ArchiGraphDocument | null;
  rawYaml: string;
  parseErrors: string[];
  validationErrors: string[];
  isDirty: boolean;

  // Actions
  loadYaml: (content: string) => void;
  updateYaml: (content: string) => void;
  getYaml: () => string;

  // Node CRUD
  addNode: (node: Node) => void;
  updateNode: (nodeId: string, updates: Partial<Node>) => void;
  deleteNode: (nodeId: string) => void;
  getNode: (nodeId: string) => Node | undefined;

  // Edge CRUD
  addEdge: (edge: Edge) => void;
  updateEdge: (index: number, updates: Partial<Edge>) => void;
  deleteEdge: (index: number) => void;
  getEdgeIndex: (from: string, to: string, kind: string) => number;
  deleteEdgesForNode: (nodeId: string) => void;

  // View CRUD
  addView: (view: View) => void;
  updateView: (viewId: string, updates: Partial<View>) => void;
  deleteView: (viewId: string) => void;

  // Rule CRUD
  addRule: (rule: Rule) => void;
  updateRule: (ruleId: string, updates: Partial<Rule>) => void;
  deleteRule: (ruleId: string) => void;

  // Auto-fix
  fixWarnings: () => number;

  // Utility
  reset: () => void;
  setDirty: (dirty: boolean) => void;
}

export const useDocumentStore = create<DocumentState>((set, get) => ({
  document: null,
  rawYaml: '',
  parseErrors: [],
  validationErrors: [],
  isDirty: false,

  loadYaml: (content: string) => {
    try {
      const doc = parseYaml(content);
      const validationErrors = validateDocument(doc);

      set({
        document: doc,
        rawYaml: content,
        parseErrors: [],
        validationErrors,
        isDirty: false,
      });
    } catch (error) {
      set({
        document: null,
        rawYaml: content,
        parseErrors: [(error as Error).message],
        validationErrors: [],
        isDirty: false,
      });
    }
  },

  updateYaml: (content: string) => {
    try {
      const doc = parseYaml(content);
      const validationErrors = validateDocument(doc);

      set({
        document: doc,
        rawYaml: content,
        parseErrors: [],
        validationErrors,
        isDirty: true,
      });
    } catch (error) {
      set({
        rawYaml: content,
        parseErrors: [(error as Error).message],
        isDirty: true,
      });
    }
  },

  getYaml: () => {
    const { document } = get();
    if (!document) return '';
    return serializeYaml(document);
  },

  // Node CRUD
  addNode: (node: Node) => {
    const { document } = get();
    if (!document) return;

    const nodeWithUuid = node.uuid ? node : { ...node, uuid: generateUid() };

    const updatedDoc = {
      ...document,
      nodes: [...document.nodes, nodeWithUuid],
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  updateNode: (nodeId: string, updates: Partial<Node>) => {
    const { document } = get();
    if (!document) return;

    const nodeIndex = document.nodes.findIndex((n) => n.id === nodeId);
    if (nodeIndex === -1) return;

    const updatedNodes = [...document.nodes];
    updatedNodes[nodeIndex] = { ...updatedNodes[nodeIndex], ...updates };

    const updatedDoc = {
      ...document,
      nodes: updatedNodes,
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  deleteNode: (nodeId: string) => {
    const { document, deleteEdgesForNode } = get();
    if (!document) return;

    // First delete all edges connected to this node
    deleteEdgesForNode(nodeId);

    // Then delete the node
    const { document: updatedDoc1 } = get();
    if (!updatedDoc1) return;

    const updatedDoc = {
      ...updatedDoc1,
      nodes: updatedDoc1.nodes.filter((n) => n.id !== nodeId),
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  getNode: (nodeId: string) => {
    const { document } = get();
    return document?.nodes.find((n) => n.id === nodeId);
  },

  // Edge CRUD
  addEdge: (edge: Edge) => {
    const { document } = get();
    if (!document) return;

    const edgeWithUuid = edge.uuid ? edge : { ...edge, uuid: generateUid() };

    const updatedDoc = {
      ...document,
      edges: [...document.edges, edgeWithUuid],
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  updateEdge: (index: number, updates: Partial<Edge>) => {
    const { document } = get();
    if (!document || index < 0 || index >= document.edges.length) return;

    const updatedEdges = [...document.edges];
    updatedEdges[index] = { ...updatedEdges[index], ...updates };

    const updatedDoc = {
      ...document,
      edges: updatedEdges,
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  deleteEdge: (index: number) => {
    const { document } = get();
    if (!document || index < 0 || index >= document.edges.length) return;

    const updatedEdges = [...document.edges];
    updatedEdges.splice(index, 1);

    const updatedDoc = {
      ...document,
      edges: updatedEdges,
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  getEdgeIndex: (from: string, to: string, kind: string) => {
    const { document } = get();
    if (!document) return -1;
    return document.edges.findIndex(
      (e) => e.from === from && e.to === to && e.kind === kind
    );
  },

  deleteEdgesForNode: (nodeId: string) => {
    const { document } = get();
    if (!document) return;

    const updatedDoc = {
      ...document,
      edges: document.edges.filter(
        (e) => e.from !== nodeId && e.to !== nodeId
      ),
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  // View CRUD
  addView: (view: View) => {
    const { document } = get();
    if (!document) return;

    const updatedDoc = {
      ...document,
      views: [...(document.views || []), view],
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  updateView: (viewId: string, updates: Partial<View>) => {
    const { document } = get();
    if (!document?.views) return;

    const viewIndex = document.views.findIndex((v) => v.id === viewId);
    if (viewIndex === -1) return;

    const updatedViews = [...document.views];
    updatedViews[viewIndex] = { ...updatedViews[viewIndex], ...updates };

    const updatedDoc = {
      ...document,
      views: updatedViews,
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  deleteView: (viewId: string) => {
    const { document } = get();
    if (!document?.views) return;

    const updatedDoc = {
      ...document,
      views: document.views.filter((v) => v.id !== viewId),
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  // Rule CRUD
  addRule: (rule: Rule) => {
    const { document } = get();
    if (!document) return;

    const updatedDoc = {
      ...document,
      rules: [...(document.rules || []), rule],
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  updateRule: (ruleId: string, updates: Partial<Rule>) => {
    const { document } = get();
    if (!document?.rules) return;

    const ruleIndex = document.rules.findIndex((r) => r.id === ruleId);
    if (ruleIndex === -1) return;

    const updatedRules = [...document.rules];
    updatedRules[ruleIndex] = { ...updatedRules[ruleIndex], ...updates };

    const updatedDoc = {
      ...document,
      rules: updatedRules,
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  deleteRule: (ruleId: string) => {
    const { document } = get();
    if (!document?.rules) return;

    const updatedDoc = {
      ...document,
      rules: document.rules.filter((r) => r.id !== ruleId),
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });
  },

  fixWarnings: () => {
    const { document } = get();
    if (!document) return 0;

    let fixCount = 0;
    const existingViewIds = new Set((document.views || []).map((v) => v.id).filter(Boolean));

    // Fix views missing id or name
    const fixedViews = (document.views || []).map((view, i) => {
      let changed = false;
      const patched = { ...view };

      if (!patched.id) {
        let baseId = patched.name
          ? `view.${patched.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '')}`
          : `view.${i + 1}`;
        // Ensure uniqueness
        while (existingViewIds.has(baseId)) {
          baseId += `_${i + 1}`;
        }
        patched.id = baseId;
        existingViewIds.add(baseId);
        changed = true;
      }

      if (!patched.name) {
        patched.name = patched.id;
        changed = true;
      }

      if (changed) fixCount++;
      return patched;
    });

    if (fixCount === 0) return 0;

    const updatedDoc = {
      ...document,
      views: fixedViews,
    };

    set({
      document: updatedDoc,
      rawYaml: serializeYaml(updatedDoc),
      validationErrors: validateDocument(updatedDoc),
      isDirty: true,
    });

    return fixCount;
  },

  reset: () => {
    set({
      document: null,
      rawYaml: '',
      parseErrors: [],
      validationErrors: [],
      isDirty: false,
    });
  },

  setDirty: (dirty: boolean) => {
    set({ isDirty: dirty });
  },
}));
