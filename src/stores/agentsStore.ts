import { create } from 'zustand';
import * as yaml from 'js-yaml';
import type { AgentNode, AgentEdge, AgentWorkflow } from '../types/agents';

// agents/.index.json tracks which workflow files exist
interface AgentsIndex {
  workflows: Array<{ id: string; filename: string }>;
}

interface AgentsState {
  workflows: AgentWorkflow[];
  selectedWorkflowId: string | null;
  selectedAgentId: string | null;
  selectedEdgeIndex: number | null;
  isDirty: boolean;

  // File I/O (Electron)
  loadWorkflows: (dir: string) => Promise<void>;
  saveWorkflow: (dir: string, workflow: AgentWorkflow) => Promise<void>;
  deleteWorkflowFile: (dir: string, workflowId: string) => Promise<void>;

  // Workflow CRUD
  createWorkflow: (name: string, description?: string) => AgentWorkflow;
  deleteWorkflow: (id: string) => void;
  updateWorkflow: (workflow: AgentWorkflow) => void;
  selectWorkflow: (id: string | null) => void;

  // Agent CRUD
  addAgent: (workflowId: string, agent: AgentNode) => void;
  updateAgent: (workflowId: string, agent: AgentNode) => void;
  deleteAgent: (workflowId: string, agentId: string) => void;

  // Edge CRUD
  addEdge: (workflowId: string, edge: AgentEdge) => void;
  updateEdge: (workflowId: string, index: number, edge: AgentEdge) => void;
  deleteEdge: (workflowId: string, index: number) => void;

  // Selection
  selectAgent: (id: string | null) => void;
  selectEdge: (index: number | null) => void;
  clearSelection: () => void;

  // Web mode persistence
  loadWorkflowsFromStorage: (schemaId: string) => void;
  saveWorkflowToStorage: (schemaId: string, workflow: AgentWorkflow) => void;
  deleteWorkflowFromStorage: (schemaId: string, workflowId: string) => void;
}

function generateWorkflowId(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `workflow.${slug}`;
}

function workflowFilename(workflow: AgentWorkflow): string {
  return `${workflow.id.replace(/\./g, '-')}.yaml`;
}

async function readIndex(dir: string): Promise<AgentsIndex> {
  const api = window.electronAPI;
  if (!api) return { workflows: [] };
  const indexPath = `${dir}/agents/.index.json`;
  if (!(await api.fs.exists(indexPath))) return { workflows: [] };
  try {
    const content = await api.fs.readFile(indexPath);
    return JSON.parse(content) as AgentsIndex;
  } catch {
    return { workflows: [] };
  }
}

async function writeIndex(dir: string, index: AgentsIndex): Promise<void> {
  const api = window.electronAPI;
  if (!api) return;
  await api.fs.writeFile(`${dir}/agents/.index.json`, JSON.stringify(index, null, 2));
}

export const useAgentsStore = create<AgentsState>((set, get) => ({
  workflows: [],
  selectedWorkflowId: null,
  selectedAgentId: null,
  selectedEdgeIndex: null,
  isDirty: false,

  loadWorkflows: async (dir: string) => {
    const api = window.electronAPI;
    if (!api) return;

    const agentsDir = `${dir}/agents`;
    if (!(await api.fs.exists(agentsDir))) return;

    const index = await readIndex(dir);
    const workflows: AgentWorkflow[] = [];

    for (const entry of index.workflows) {
      const filePath = `${agentsDir}/${entry.filename}`;
      if (!(await api.fs.exists(filePath))) continue;
      try {
        const content = await api.fs.readFile(filePath);
        const parsed = yaml.load(content) as AgentWorkflow;
        if (parsed && parsed.id && parsed.name) {
          if (!Array.isArray(parsed.agents)) parsed.agents = [];
          if (!Array.isArray(parsed.edges)) parsed.edges = [];
          workflows.push(parsed);
        }
      } catch {
        // Skip malformed files
      }
    }

    set({ workflows });
  },

  saveWorkflow: async (dir: string, workflow: AgentWorkflow) => {
    const api = window.electronAPI;
    if (!api) return;

    const agentsDir = `${dir}/agents`;
    if (!(await api.fs.exists(agentsDir))) {
      await api.fs.mkdir(agentsDir);
    }

    const filename = workflowFilename(workflow);
    const content = yaml.dump(workflow, {
      indent: 2,
      lineWidth: 120,
      noRefs: true,
      sortKeys: false,
      quotingType: '"',
      forceQuotes: false,
    });

    await api.fs.writeFile(`${agentsDir}/${filename}`, content);

    // Update index
    const index = await readIndex(dir);
    const existing = index.workflows.findIndex((e) => e.id === workflow.id);
    if (existing === -1) {
      index.workflows.push({ id: workflow.id, filename });
    } else {
      index.workflows[existing] = { id: workflow.id, filename };
    }
    await writeIndex(dir, index);
  },

  deleteWorkflowFile: async (dir: string, workflowId: string) => {
    const api = window.electronAPI;
    if (!api) return;

    // Remove from index (we can't delete the file, but we can remove from index)
    const index = await readIndex(dir);
    index.workflows = index.workflows.filter((e) => e.id !== workflowId);
    await writeIndex(dir, index);
    // Note: the actual .yaml file stays on disk but won't be loaded next time
  },

  createWorkflow: (name: string, description?: string): AgentWorkflow => {
    const id = generateWorkflowId(name);
    const { workflows } = get();
    let finalId = id;
    let counter = 2;
    while (workflows.find((w) => w.id === finalId)) {
      finalId = `${id}-${counter++}`;
    }

    const workflow: AgentWorkflow = {
      version: '0.1',
      id: finalId,
      name,
      description,
      agents: [],
      edges: [],
    };

    set((s) => ({
      workflows: [...s.workflows, workflow],
      selectedWorkflowId: finalId,
      selectedAgentId: null,
      selectedEdgeIndex: null,
    }));

    return workflow;
  },

  deleteWorkflow: (id: string) => {
    const { selectedWorkflowId } = get();
    set((s) => ({
      workflows: s.workflows.filter((w) => w.id !== id),
      selectedWorkflowId: selectedWorkflowId === id ? null : selectedWorkflowId,
      selectedAgentId: null,
      selectedEdgeIndex: null,
    }));
  },

  updateWorkflow: (workflow: AgentWorkflow) => {
    set((s) => ({
      workflows: s.workflows.map((w) => (w.id === workflow.id ? workflow : w)),
    }));
  },

  selectWorkflow: (id: string | null) => {
    set({ selectedWorkflowId: id, selectedAgentId: null, selectedEdgeIndex: null });
  },

  addAgent: (workflowId: string, agent: AgentNode) => {
    set((s) => ({
      workflows: s.workflows.map((w) =>
        w.id === workflowId ? { ...w, agents: [...w.agents, agent] } : w
      ),
      selectedAgentId: agent.id,
      selectedEdgeIndex: null,
    }));
  },

  updateAgent: (workflowId: string, agent: AgentNode) => {
    set((s) => ({
      workflows: s.workflows.map((w) =>
        w.id === workflowId
          ? { ...w, agents: w.agents.map((a) => (a.id === agent.id ? agent : a)) }
          : w
      ),
    }));
  },

  deleteAgent: (workflowId: string, agentId: string) => {
    set((s) => ({
      workflows: s.workflows.map((w) =>
        w.id === workflowId
          ? {
              ...w,
              agents: w.agents.filter((a) => a.id !== agentId),
              edges: w.edges.filter((e) => e.from !== agentId && e.to !== agentId),
            }
          : w
      ),
      selectedAgentId: s.selectedAgentId === agentId ? null : s.selectedAgentId,
    }));
  },

  addEdge: (workflowId: string, edge: AgentEdge) => {
    set((s) => {
      const workflow = s.workflows.find((w) => w.id === workflowId);
      if (!workflow) return s;
      const newEdgeIndex = workflow.edges.length;
      return {
        workflows: s.workflows.map((w) =>
          w.id === workflowId ? { ...w, edges: [...w.edges, edge] } : w
        ),
        selectedEdgeIndex: newEdgeIndex,
        selectedAgentId: null,
      };
    });
  },

  updateEdge: (workflowId: string, index: number, edge: AgentEdge) => {
    set((s) => ({
      workflows: s.workflows.map((w) =>
        w.id === workflowId
          ? { ...w, edges: w.edges.map((e, i) => (i === index ? edge : e)) }
          : w
      ),
    }));
  },

  deleteEdge: (workflowId: string, index: number) => {
    set((s) => ({
      workflows: s.workflows.map((w) =>
        w.id === workflowId
          ? { ...w, edges: w.edges.filter((_, i) => i !== index) }
          : w
      ),
      selectedEdgeIndex: null,
    }));
  },

  selectAgent: (id: string | null) => {
    set({ selectedAgentId: id, selectedEdgeIndex: null });
  },

  selectEdge: (index: number | null) => {
    set({ selectedEdgeIndex: index, selectedAgentId: null });
  },

  clearSelection: () => {
    set({ selectedAgentId: null, selectedEdgeIndex: null });
  },

  loadWorkflowsFromStorage: (schemaId: string) => {
    try {
      const indexKey = `agents:${schemaId}:workflows`;
      const ids = JSON.parse(localStorage.getItem(indexKey) || '[]') as string[];
      const workflows: AgentWorkflow[] = [];

      for (const id of ids) {
        const workflowKey = `agents:${schemaId}:workflow:${id}`;
        const content = localStorage.getItem(workflowKey);
        if (content) {
          try {
            const parsed = yaml.load(content) as AgentWorkflow;
            if (parsed && parsed.id && parsed.name) {
              if (!Array.isArray(parsed.agents)) parsed.agents = [];
              if (!Array.isArray(parsed.edges)) parsed.edges = [];
              workflows.push(parsed);
            }
          } catch {
            // Skip malformed
          }
        }
      }

      set({ workflows });
    } catch {
      // localStorage error — skip
    }
  },

  saveWorkflowToStorage: (schemaId: string, workflow: AgentWorkflow) => {
    try {
      const content = yaml.dump(workflow, {
        indent: 2,
        lineWidth: 120,
        noRefs: true,
        sortKeys: false,
      });

      const workflowKey = `agents:${schemaId}:workflow:${workflow.id}`;
      localStorage.setItem(workflowKey, content);

      const indexKey = `agents:${schemaId}:workflows`;
      const ids = JSON.parse(localStorage.getItem(indexKey) || '[]') as string[];
      if (!ids.includes(workflow.id)) {
        localStorage.setItem(indexKey, JSON.stringify([...ids, workflow.id]));
      }
    } catch {
      // localStorage error — skip
    }
  },

  deleteWorkflowFromStorage: (schemaId: string, workflowId: string) => {
    try {
      localStorage.removeItem(`agents:${schemaId}:workflow:${workflowId}`);
      const indexKey = `agents:${schemaId}:workflows`;
      const ids = JSON.parse(localStorage.getItem(indexKey) || '[]') as string[];
      localStorage.setItem(indexKey, JSON.stringify(ids.filter((id) => id !== workflowId)));
    } catch {
      // localStorage error — skip
    }
  },
}));
