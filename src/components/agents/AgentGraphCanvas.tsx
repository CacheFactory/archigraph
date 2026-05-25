import { useEffect, useRef, useCallback } from 'react';
import cytoscape from 'cytoscape';
import type { Core } from 'cytoscape';
import { useAgentsStore } from '../../stores/agentsStore';
import type { AgentWorkflow } from '../../types/agents';

// Layout plugins are already registered globally by GraphCanvas.tsx (singletons)

const ROLE_COLORS: Record<string, string> = {
  product: '#a855f7',
  engineer: '#3b82f6',
  qa: '#22c55e',
  analyst: '#eab308',
  reviewer: '#f97316',
  orchestrator: '#ef4444',
};

const DEFAULT_NODE_COLOR = '#64748b';

function buildAgentStyles(): cytoscape.Stylesheet[] {
  return [
    {
      selector: 'node',
      style: {
        'background-color': DEFAULT_NODE_COLOR,
        'border-width': 2,
        'border-color': '#475569',
        'label': 'data(label)',
        'color': '#e2e8f0',
        'font-size': '12px',
        'text-valign': 'center',
        'text-halign': 'center',
        'text-wrap': 'wrap',
        'text-max-width': '120px',
        'width': 'label',
        'height': 'label',
        'padding': '12px',
        'shape': 'round-rectangle',
        'min-width': 80,
        'min-height': 40,
      } as cytoscape.Css.Node,
    },
    {
      selector: 'node[role="product"]',
      style: { 'background-color': ROLE_COLORS.product, 'border-color': '#9333ea' } as cytoscape.Css.Node,
    },
    {
      selector: 'node[role="engineer"]',
      style: { 'background-color': ROLE_COLORS.engineer, 'border-color': '#2563eb' } as cytoscape.Css.Node,
    },
    {
      selector: 'node[role="qa"]',
      style: { 'background-color': ROLE_COLORS.qa, 'border-color': '#16a34a' } as cytoscape.Css.Node,
    },
    {
      selector: 'node[role="analyst"]',
      style: { 'background-color': ROLE_COLORS.analyst, 'border-color': '#ca8a04' } as cytoscape.Css.Node,
    },
    {
      selector: 'node[role="reviewer"]',
      style: { 'background-color': ROLE_COLORS.reviewer, 'border-color': '#ea580c' } as cytoscape.Css.Node,
    },
    {
      selector: 'node[role="orchestrator"]',
      style: { 'background-color': ROLE_COLORS.orchestrator, 'border-color': '#dc2626' } as cytoscape.Css.Node,
    },
    {
      selector: 'node[nodeKind="start"]',
      style: {
        'background-color': '#15803d',
        'border-color': '#22c55e',
        'border-width': 3,
        'shape': 'ellipse',
        'width': 48,
        'height': 48,
        'min-width': 0,
        'min-height': 0,
        'padding': '0px',
        'font-size': '11px',
        'font-weight': 'bold',
      } as cytoscape.Css.Node,
    },
    {
      selector: 'node[nodeKind="end"]',
      style: {
        'background-color': '#991b1b',
        'border-color': '#ef4444',
        'border-width': 4,
        'shape': 'ellipse',
        'width': 48,
        'height': 48,
        'min-width': 0,
        'min-height': 0,
        'padding': '0px',
        'font-size': '11px',
        'font-weight': 'bold',
      } as cytoscape.Css.Node,
    },
    {
      selector: 'node:selected',
      style: {
        'border-width': 3,
        'border-color': '#60a5fa',
      } as cytoscape.Css.Node,
    },
    {
      selector: 'edge',
      style: {
        'width': 2,
        'line-color': '#475569',
        'target-arrow-color': '#475569',
        'target-arrow-shape': 'triangle',
        'curve-style': 'bezier',
        'label': 'data(label)',
        'font-size': '10px',
        'color': '#94a3b8',
        'text-background-color': '#1e293b',
        'text-background-opacity': 0.8,
        'text-background-padding': '2px',
        'text-background-shape': 'roundrectangle',
      } as cytoscape.Css.Edge,
    },
    {
      selector: 'edge:selected',
      style: {
        'line-color': '#60a5fa',
        'target-arrow-color': '#60a5fa',
        'width': 3,
      } as cytoscape.Css.Edge,
    },
    {
      selector: 'node.faded',
      style: { 'opacity': 0.3 } as cytoscape.Css.Node,
    },
    {
      selector: 'edge.faded',
      style: { 'opacity': 0.15 } as cytoscape.Css.Edge,
    },
  ];
}

function workflowToCyElements(workflow: AgentWorkflow) {
  const nodes = workflow.agents.map((agent) => ({
    data: {
      id: agent.id,
      label: agent.name,
      role: agent.role || '',
      nodeKind: agent.kind || 'agent',
    },
  }));

  const edges = workflow.edges.map((edge, i) => ({
    data: {
      id: `edge-${i}-${edge.from}-${edge.to}`,
      source: edge.from,
      target: edge.to,
      label: edge.label || edge.trigger || edge.condition || '',
      condition: edge.condition || '',
    },
  }));

  return { nodes, edges };
}

interface AgentGraphCanvasProps {
  workflowId: string;
  onAddAgent: () => void;
  onAddEdge: () => void;
}

export function AgentGraphCanvas({ workflowId, onAddAgent, onAddEdge }: AgentGraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);

  const workflows = useAgentsStore((s) => s.workflows);
  const selectAgent = useAgentsStore((s) => s.selectAgent);
  const selectEdge = useAgentsStore((s) => s.selectEdge);
  const clearSelection = useAgentsStore((s) => s.clearSelection);
  const selectedAgentId = useAgentsStore((s) => s.selectedAgentId);
  const selectedEdgeIndex = useAgentsStore((s) => s.selectedEdgeIndex);

  const workflow = workflows.find((w) => w.id === workflowId);

  // Initialize Cytoscape
  useEffect(() => {
    if (!containerRef.current) return;

    const cy = cytoscape({
      container: containerRef.current,
      style: buildAgentStyles(),
      layout: { name: 'preset' },
      minZoom: 0.2,
      maxZoom: 3,
      wheelSensitivity: 0.3,
    });

    cy.on('tap', 'node', (evt) => {
      selectAgent(evt.target.id());
    });

    cy.on('tap', 'edge', (evt) => {
      const edgeData = evt.target.data();
      const currentWorkflow = useAgentsStore.getState().workflows.find(
        (w) => w.id === workflowId
      );
      if (!currentWorkflow) return;
      const idx = currentWorkflow.edges.findIndex(
        (e) => e.from === edgeData.source && e.to === edgeData.target
      );
      if (idx !== -1) selectEdge(idx);
    });

    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        clearSelection();
      }
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, [workflowId]);

  // Update elements when workflow changes
  useEffect(() => {
    if (!cyRef.current || !workflow) return;
    const cy = cyRef.current;
    const { nodes, edges } = workflowToCyElements(workflow);

    const newNodeIds = new Set(nodes.map((n) => n.data.id));
    const newEdgeIds = new Set(edges.map((e) => e.data.id));
    const oldNodeIds = new Set(cy.nodes().map((n) => n.id()));
    const oldEdgeIds = new Set(cy.edges().map((e) => e.id()));

    const structureChanged =
      newNodeIds.size !== oldNodeIds.size ||
      newEdgeIds.size !== oldEdgeIds.size ||
      [...newNodeIds].some((id) => !oldNodeIds.has(id)) ||
      [...newEdgeIds].some((id) => !oldEdgeIds.has(id));

    cy.batch(() => {
      if (structureChanged) {
        cy.elements().remove();
        cy.add([...nodes, ...edges]);
      } else {
        for (const nodeDef of nodes) {
          const ele = cy.getElementById(nodeDef.data.id);
          if (ele.length) ele.data(nodeDef.data);
        }
        for (const edgeDef of edges) {
          const ele = cy.getElementById(edgeDef.data.id);
          if (ele.length) ele.data(edgeDef.data);
        }
      }
    });

    if (structureChanged && nodes.length > 0) {
      cy.layout({
        name: 'dagre',
        rankDir: 'LR',
        nodeSep: 60,
        rankSep: 100,
        animate: true,
        animationDuration: 250,
        fit: true,
        padding: 40,
      } as cytoscape.LayoutOptions).run();
    }
  }, [workflow]);

  // Handle selection highlighting
  useEffect(() => {
    if (!cyRef.current || !workflow) return;
    const cy = cyRef.current;

    cy.batch(() => {
      cy.elements().unselect();
      cy.elements().removeClass('faded');

      if (selectedAgentId) {
        cy.elements().addClass('faded');
        const node = cy.getElementById(selectedAgentId);
        if (node.length) {
          node.removeClass('faded');
          node.select();
          node.connectedEdges().removeClass('faded');
          node.neighborhood('node').removeClass('faded');
        }
      }

      if (selectedEdgeIndex !== null && workflow) {
        const edge = workflow.edges[selectedEdgeIndex];
        if (edge) {
          cy.elements().addClass('faded');
          const cyEdge = cy.edges(`[source="${edge.from}"][target="${edge.to}"]`);
          if (cyEdge.length) {
            cyEdge.removeClass('faded');
            cyEdge.select();
            cyEdge.connectedNodes().removeClass('faded');
          }
        }
      }
    });
  }, [selectedAgentId, selectedEdgeIndex, workflow]);

  const fitGraph = useCallback(() => {
    cyRef.current?.fit(undefined, 50);
  }, []);

  const centerGraph = useCallback(() => {
    cyRef.current?.center();
  }, []);

  const runLayout = useCallback((layoutName: string) => {
    if (!cyRef.current) return;
    const options: cytoscape.LayoutOptions =
      layoutName === 'dagre-lr'
        ? ({ name: 'dagre', rankDir: 'LR', nodeSep: 60, rankSep: 100, animate: true, animationDuration: 250, fit: true, padding: 40 } as cytoscape.LayoutOptions)
        : layoutName === 'dagre-tb'
        ? ({ name: 'dagre', rankDir: 'TB', nodeSep: 60, rankSep: 100, animate: true, animationDuration: 250, fit: true, padding: 40 } as cytoscape.LayoutOptions)
        : ({ name: layoutName, animate: true, animationDuration: 300, fit: true, padding: 40 } as cytoscape.LayoutOptions);
    cyRef.current.layout(options).run();
  }, []);

  return (
    <div className="relative flex-1 h-full">
      <div ref={containerRef} className="w-full h-full bg-gray-950" />

      {/* Empty state */}
      {workflow && workflow.agents.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center text-gray-600">
            <p className="text-sm">No agents yet.</p>
            <p className="text-xs mt-1">Click "+ Agent" to add your first agent.</p>
          </div>
        </div>
      )}

      {/* Toolbar: top-left */}
      <div className="absolute top-3 left-3 flex gap-2">
        <button
          onClick={onAddAgent}
          className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
        >
          + Agent
        </button>
        <button
          onClick={onAddEdge}
          disabled={!workflow || workflow.agents.length < 2}
          className="px-3 py-1.5 bg-gray-700 text-gray-200 text-sm rounded hover:bg-gray-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          + Edge
        </button>
      </div>

      {/* Toolbar: bottom-right */}
      <div className="absolute bottom-4 right-4 flex gap-2">
        <button
          onClick={fitGraph}
          className="px-3 py-1.5 bg-gray-800 text-gray-200 text-sm rounded hover:bg-gray-700 transition-colors"
        >
          Fit
        </button>
        <button
          onClick={centerGraph}
          className="px-3 py-1.5 bg-gray-800 text-gray-200 text-sm rounded hover:bg-gray-700 transition-colors"
        >
          Center
        </button>
        <select
          onChange={(e) => runLayout(e.target.value)}
          defaultValue="dagre-lr"
          className="px-3 py-1.5 bg-gray-800 text-gray-200 text-sm rounded hover:bg-gray-700 transition-colors"
        >
          <option value="dagre-lr">Dagre (LR)</option>
          <option value="dagre-tb">Dagre (TB)</option>
          <option value="fcose">fCoSE</option>
          <option value="cola">Cola</option>
          <option value="circle">Circle</option>
          <option value="grid">Grid</option>
        </select>
      </div>
    </div>
  );
}
