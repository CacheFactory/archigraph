import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { TopBar } from './TopBar';
import type { NavLevel } from './TopBar';
import { Sidebar } from './Sidebar';
import { Inspector } from './Inspector';
import { GraphCanvas } from '../graph';
import { CreateNodeDialog } from '../crud/CreateNodeDialog';
import { CreateEdgeDialog } from '../crud/CreateEdgeDialog';
import { EditNodeDialog } from '../crud/EditNodeDialog';
import { EditEdgeDialog } from '../crud/EditEdgeDialog';
import { DeleteConfirmDialog } from '../crud/DeleteConfirmDialog';
import { useDocumentStore, useSelectionStore, useSchemaStore, useSessionStore, useProjectStore, useChatStore } from '../../stores';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { TerminalPanel } from '../terminal';
import { ChatPanel } from '../chat';
import { SchemaEditorPanel } from '../schema-editor/SchemaEditorPanel';
import { BuildDialog } from '../build/BuildDialog';
import { AgentEditorPanel } from '../agents';
import * as yaml from 'js-yaml';

const BLANK_SUB = `\
archigraph: "0.3"

meta:
  system: "Sub-Graph"
  description: ""

nodes: []
edges: []
`;

export function AppShell() {
  const { schemaId, archigraphId } = useParams<{ schemaId: string; archigraphId: string }>();
  const navigate = useNavigate();

  const loadYaml = useDocumentStore((state) => state.loadYaml);
  const isDirty = useDocumentStore((state) => state.isDirty);
  const getYaml = useDocumentStore((state) => state.getYaml);
  const setDirty = useDocumentStore((state) => state.setDirty);
  const document = useDocumentStore((state) => state.document);
  const loadSchema = useSchemaStore((state) => state.loadSchema);
  const schema = useSchemaStore((state) => state.schema);
  const selectedNodeId = useSelectionStore((state) => state.selectedNodeId);

  const getSchemaYaml = useWorkspaceStore((s) => s.getSchemaYaml);
  const getDocumentYaml = useWorkspaceStore((s) => s.getDocumentYaml);
  const saveDocumentYaml = useWorkspaceStore((s) => s.saveDocumentYaml);
  const getSubArchigraphYaml = useWorkspaceStore((s) => s.getSubArchigraphYaml);
  const saveSubArchigraphYaml = useWorkspaceStore((s) => s.saveSubArchigraphYaml);

  const projectDir = useProjectStore((s) => s.projectDir);
  const projectLoaded = useProjectStore((s) => s.loaded);
  const saveProjectDocument = useProjectStore((s) => s.saveDocument);

  // In project mode, document is already loaded by projectStore
  const isProjectMode = !!projectDir;
  const [loaded, setLoaded] = useState(isProjectMode && projectLoaded);

  // Navigation stack for sub-archigraphs
  const [navStack, setNavStack] = useState<NavLevel[]>([]);
  // Keep a ref to the root document YAML so we can restore it
  const rootYamlRef = useRef<string | null>(null);

  // Mark as loaded when project is ready (Electron mode)
  useEffect(() => {
    if (isProjectMode && projectLoaded && !loaded) {
      rootYamlRef.current = getYaml();
      setLoaded(true);
    }
  }, [isProjectMode, projectLoaded, loaded, getYaml]);

  // Load schema and document from localStorage on mount / route change (web mode only)
  useEffect(() => {
    if (isProjectMode) return;
    if (!schemaId || !archigraphId) return;

    const schemaYaml = getSchemaYaml(schemaId);
    if (schemaYaml) {
      loadSchema(schemaYaml);
    }

    const docYaml = getDocumentYaml(schemaId, archigraphId);
    if (docYaml) {
      rootYamlRef.current = docYaml;
      loadYaml(docYaml);
      setLoaded(true);
      setNavStack([]);
    } else {
      navigate('/');
    }
  }, [isProjectMode, schemaId, archigraphId]);

  // Auto-save debounce - route save to correct target based on navStack
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const navStackRef = useRef(navStack);
  navStackRef.current = navStack;

  useEffect(() => {
    if (!isDirty || !loaded) return;

    // In web mode, also need schemaId/archigraphId
    if (!isProjectMode && (!schemaId || !archigraphId)) return;

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const currentStack = navStackRef.current;

      if (isProjectMode) {
        // File-based save
        if (currentStack.length === 0) {
          saveProjectDocument();
          rootYamlRef.current = getYaml();
        } else {
          // Sub-graphs still go through workspaceStore for now
          setDirty(false);
        }
      } else {
        const yamlStr = getYaml();
        if (!yamlStr || !schemaId || !archigraphId) return;

        if (currentStack.length === 0) {
          saveDocumentYaml(schemaId, archigraphId, yamlStr);
          rootYamlRef.current = yamlStr;
        } else {
          const path = currentStack.map((l) => l.nodeId);
          saveSubArchigraphYaml(schemaId, archigraphId, path, yamlStr);
        }
        setDirty(false);
      }
    }, 1500);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [isDirty, loaded, isProjectMode, schemaId, archigraphId, getYaml, saveDocumentYaml, saveSubArchigraphYaml, setDirty, saveProjectDocument]);

  // Drill down into a node's sub-archigraph
  const handleDrillDown = useCallback((nodeId: string) => {
    if (!isProjectMode && (!schemaId || !archigraphId)) return;

    // Flush current dirty state before navigating
    const currentYaml = getYaml();
    if (currentYaml && isDirty) {
      const currentStack = navStackRef.current;
      if (isProjectMode) {
        if (currentStack.length === 0) {
          saveProjectDocument();
          rootYamlRef.current = currentYaml;
        }
      } else if (schemaId && archigraphId) {
        if (currentStack.length === 0) {
          saveDocumentYaml(schemaId, archigraphId, currentYaml);
          rootYamlRef.current = currentYaml;
        } else {
          const path = currentStack.map((l) => l.nodeId);
          saveSubArchigraphYaml(schemaId, archigraphId, path, currentYaml);
        }
      }
      setDirty(false);
    }

    // Get node name for breadcrumb
    const node = useDocumentStore.getState().getNode(nodeId);
    const nodeName = node?.name || nodeId;

    // Build new path
    const newStack = [...navStackRef.current, { nodeId, nodeName }];
    const path = newStack.map((l) => l.nodeId);

    // Load sub-archigraph or create blank
    let subYaml = BLANK_SUB;
    if (!isProjectMode && schemaId && archigraphId) {
      const existing = getSubArchigraphYaml(schemaId, archigraphId, path);
      if (existing) {
        subYaml = existing;
      } else {
        saveSubArchigraphYaml(schemaId, archigraphId, path, subYaml);
      }
    }

    setNavStack(newStack);
    loadYaml(subYaml);
    useSelectionStore.getState().clearSelection();
  }, [isProjectMode, schemaId, archigraphId, getYaml, isDirty, saveDocumentYaml, saveSubArchigraphYaml, setDirty, loadYaml, getSubArchigraphYaml, saveProjectDocument]);

  // Navigate back to a specific depth (0 = root)
  const handleNavigateBack = useCallback((depth: number) => {
    if (!isProjectMode && (!schemaId || !archigraphId)) return;

    // Flush current dirty state
    const currentYaml = getYaml();
    if (currentYaml && isDirty) {
      const currentStack = navStackRef.current;
      if (isProjectMode) {
        if (currentStack.length === 0) {
          saveProjectDocument();
          rootYamlRef.current = currentYaml;
        }
      } else if (schemaId && archigraphId) {
        if (currentStack.length === 0) {
          saveDocumentYaml(schemaId, archigraphId, currentYaml);
          rootYamlRef.current = currentYaml;
        } else {
          const path = currentStack.map((l) => l.nodeId);
          saveSubArchigraphYaml(schemaId, archigraphId, path, currentYaml);
        }
      }
      setDirty(false);
    }

    if (depth === 0) {
      // Go back to root
      let rootYaml = rootYamlRef.current;
      if (!rootYaml && !isProjectMode && schemaId && archigraphId) {
        rootYaml = getDocumentYaml(schemaId, archigraphId);
      }
      if (rootYaml) {
        loadYaml(rootYaml);
      }
      setNavStack([]);
    } else {
      // Go back to a specific sub-level
      const newStack = navStackRef.current.slice(0, depth);
      if (!isProjectMode && schemaId && archigraphId) {
        const path = newStack.map((l) => l.nodeId);
        const subYaml = getSubArchigraphYaml(schemaId, archigraphId, path);
        if (subYaml) {
          loadYaml(subYaml);
        }
      }
      setNavStack(newStack);
    }
    useSelectionStore.getState().clearSelection();
  }, [isProjectMode, schemaId, archigraphId, getYaml, isDirty, saveDocumentYaml, saveSubArchigraphYaml, setDirty, loadYaml, getDocumentYaml, getSubArchigraphYaml, saveProjectDocument]);

  // Compute sub-graph node count for selected node (for inspector button)
  const subGraphNodeCount = (() => {
    if (!selectedNodeId) return null;
    if (!isProjectMode && (!schemaId || !archigraphId)) return null;
    const node = document?.nodes.find((n) => n.id === selectedNodeId);
    if (!node || !schema.nodeKinds[node.kind]?.recursive) return null;

    if (!isProjectMode && schemaId && archigraphId) {
      const path = [...navStack.map((l) => l.nodeId), selectedNodeId];
      const subYaml = getSubArchigraphYaml(schemaId, archigraphId, path);
      if (!subYaml) return null;
      try {
        const parsed = yaml.load(subYaml) as { nodes?: unknown[] };
        return parsed?.nodes?.length ?? 0;
      } catch {
        return null;
      }
    }
    return null;
  })();

  // Auto-open schema editor if flagged (new workspace flow)
  const openSchemaEditorOnLoad = useProjectStore((s) => s.openSchemaEditorOnLoad);

  // Dialog states
  const [showSchemaEditor, setShowSchemaEditor] = useState(false);
  const [showBuild, setShowBuild] = useState(false);
  const [showAgents, setShowAgents] = useState(false);
  const [showCreateNode, setShowCreateNode] = useState(false);
  const [showCreateEdge, setShowCreateEdge] = useState(false);
  const [editNodeId, setEditNodeId] = useState<string | null>(null);
  const [editEdgeIndex, setEditEdgeIndex] = useState<number | null>(null);
  const [deleteNodeId, setDeleteNodeId] = useState<string | null>(null);
  const [deleteEdgeIndex, setDeleteEdgeIndex] = useState<number | null>(null);

  const deleteNode = useDocumentStore((state) => state.deleteNode);
  const deleteEdge = useDocumentStore((state) => state.deleteEdge);
  const clearSelection = useSelectionStore((state) => state.clearSelection);

  const handleDeleteNode = () => {
    if (deleteNodeId) {
      deleteNode(deleteNodeId);
      clearSelection();
      setDeleteNodeId(null);
    }
  };

  const handleDeleteEdge = () => {
    if (deleteEdgeIndex !== null) {
      deleteEdge(deleteEdgeIndex);
      clearSelection();
      setDeleteEdgeIndex(null);
    }
  };

  useEffect(() => {
    if (openSchemaEditorOnLoad) {
      setShowSchemaEditor(true);
      useProjectStore.setState({ openSchemaEditorOnLoad: false });
    }
  }, [openSchemaEditorOnLoad]);

  // Open AI chat with greeting on blank document
  useEffect(() => {
    if (!loaded || !document || !window.electronAPI?.ai) return;
    const isBlank = document.nodes.length === 0 && document.edges.length === 0;
    if (!isBlank) return;

    const chat = useChatStore.getState();
    if (chat.messages.length > 0 || chat.panelOpen) return;

    useChatStore.setState({
      panelOpen: true,
      messages: [
        {
          id: `msg-welcome-${Date.now()}`,
          role: 'assistant',
          content: "What should we make? Describe a system and I'll build out the architecture for you.",
          timestamp: Date.now(),
        },
      ],
    });
  }, [loaded, document]);

  const hasTerminalSessions = useSessionStore((s) => s.sessions.size > 0);

  return (
    <div className="h-full flex flex-col bg-gray-950">
      <TopBar
        onBuild={() => setShowBuild(true)}
        schemaId={schemaId}
        navStack={navStack}
        onNavigateBack={handleNavigateBack}
        onOpenSchemaEditor={() => setShowSchemaEditor(true)}
        // onOpenAgents={() => setShowAgents(true)}
      />

      <div className="flex-1 flex flex-col overflow-hidden" style={{ minHeight: 0 }}>
        <div className="flex-1 flex overflow-hidden relative" style={{ minHeight: 0 }}>
          <Sidebar />

          <main className="flex-1 relative">
            <GraphCanvas onDrillDown={handleDrillDown} />
          </main>

          <Inspector
            onEditNode={setEditNodeId}
            onDeleteNode={setDeleteNodeId}
            onEditEdge={setEditEdgeIndex}
            onDeleteEdge={setDeleteEdgeIndex}
            onDrillDown={handleDrillDown}
            subGraphNodeCount={subGraphNodeCount}
          />

          <ChatPanel />
        </div>

        {hasTerminalSessions && <TerminalPanel />}
      </div>

      {/* Dialogs */}
      {showCreateNode && (
        <CreateNodeDialog onClose={() => setShowCreateNode(false)} />
      )}
      {showCreateEdge && (
        <CreateEdgeDialog onClose={() => setShowCreateEdge(false)} />
      )}
      {editNodeId && (
        <EditNodeDialog
          nodeId={editNodeId}
          onClose={() => setEditNodeId(null)}
        />
      )}
      {editEdgeIndex !== null && (
        <EditEdgeDialog
          edgeIndex={editEdgeIndex}
          onClose={() => setEditEdgeIndex(null)}
        />
      )}
      {deleteNodeId && (
        <DeleteConfirmDialog
          title="Delete Node"
          message="Are you sure you want to delete this node? All connected edges will also be removed."
          onConfirm={handleDeleteNode}
          onCancel={() => setDeleteNodeId(null)}
        />
      )}
      {deleteEdgeIndex !== null && (
        <DeleteConfirmDialog
          title="Delete Edge"
          message="Are you sure you want to delete this edge?"
          onConfirm={handleDeleteEdge}
          onCancel={() => setDeleteEdgeIndex(null)}
        />
      )}
      {showSchemaEditor && (
        <SchemaEditorPanel onClose={() => setShowSchemaEditor(false)} />
      )}
      {showBuild && (
        <BuildDialog onClose={() => setShowBuild(false)} />
      )}
      {showAgents && (
        <AgentEditorPanel onClose={() => setShowAgents(false)} />
      )}
    </div>
  );
}
