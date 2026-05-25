import { useEffect, useRef, useCallback, useMemo } from 'react';
import cytoscape from 'cytoscape';
import type { Core, EdgeSingular } from 'cytoscape';
// @ts-expect-error cytoscape-dagre has no types
import dagre from 'cytoscape-dagre';
// @ts-expect-error cytoscape-cola has no types
import cola from 'cytoscape-cola';
// @ts-expect-error cytoscape-cose-bilkent has no types
import coseBilkent from 'cytoscape-cose-bilkent';
// @ts-expect-error cytoscape-fcose has no types
import fcose from 'cytoscape-fcose';
// @ts-expect-error cytoscape-elk has no types
import elk from 'cytoscape-elk';
// @ts-expect-error cytoscape-klay has no types
import klay from 'cytoscape-klay';
import { useDocumentStore, useSchemaStore, useFilterStore, useSelectionStore, useSessionStore } from '../../stores';
import { transformToElements, applyFilters, applyViewFilter } from '../../lib/graph/transform';
import { generateStyles, getDagreLayoutOptions } from '../../lib/graph/styles';

// Register layout extensions
cytoscape.use(dagre);
cytoscape.use(cola);
cytoscape.use(coseBilkent);
cytoscape.use(fcose);
cytoscape.use(elk);
cytoscape.use(klay);

interface GraphCanvasProps {
  onDrillDown?: (nodeId: string) => void;
}

export function GraphCanvas({ onDrillDown }: GraphCanvasProps = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const drillDownRef = useRef(onDrillDown);
  drillDownRef.current = onDrillDown;

  const document = useDocumentStore((state) => state.document);
  const schema = useSchemaStore((state) => state.schema);
  const selectNode = useSelectionStore((state) => state.selectNode);
  const clearSelection = useSelectionStore((state) => state.clearSelection);

  const enabledLayers = useFilterStore((state) => state.enabledLayers);
  const enabledNodeKinds = useFilterStore((state) => state.enabledNodeKinds);
  const enabledEdgeKinds = useFilterStore((state) => state.enabledEdgeKinds);
  const enabledTags = useFilterStore((state) => state.enabledTags);
  const selectedViewId = useFilterStore((state) => state.selectedViewId);

  // Track nodes with active Claude Code sessions.
  // Derive a stable string key so the graph only re-renders when the set of
  // active node IDs actually changes, not on every PTY output chunk.
  const activeSessionKey = useSessionStore((state) => {
    const ids: string[] = [];
    for (const session of state.sessions.values()) {
      if (session.status !== 'exited') {
        ids.push(session.nodeId);
      }
    }
    return ids.sort().join(',');
  });

  const activeSessionNodeIds = useMemo(() => {
    if (!activeSessionKey) return new Set<string>();
    return new Set(activeSessionKey.split(','));
  }, [activeSessionKey]);

  // Initialize Cytoscape
  useEffect(() => {
    if (!containerRef.current) return;

    const cy = cytoscape({
      container: containerRef.current,
      style: generateStyles(schema),
      layout: { name: 'preset' },
      minZoom: 0.1,
      maxZoom: 3,
      wheelSensitivity: 0.3,
    });

    // Event handlers
    cy.on('tap', 'node', (evt) => {
      const nodeId = evt.target.id();
      const originalEvent = evt.originalEvent as MouseEvent;
      if (originalEvent.shiftKey) {
        useSelectionStore.getState().toggleNode(nodeId);
      } else {
        selectNode(nodeId);
      }
    });

    cy.on('tap', 'edge', (evt) => {
      const edgeData = evt.target.data();
      // Use getState() to avoid stale closure over document
      const currentDoc = useDocumentStore.getState().document;
      const edges = currentDoc?.edges || [];
      const idx = edges.findIndex(
        (e) => e.from === edgeData.source && e.to === edgeData.target && e.kind === edgeData.kind
      );
      if (idx !== -1) {
        useSelectionStore.getState().selectEdge(idx);
      }
    });

    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        clearSelection();
      }
    });

    // Double-click on recursive node to drill down
    cy.on('dbltap', 'node.recursive', (evt) => {
      const nodeId = evt.target.id();
      drillDownRef.current?.(nodeId);
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, []);

  // Update styles when schema changes
  useEffect(() => {
    if (cyRef.current) {
      cyRef.current.style(generateStyles(schema));
    }
  }, [schema]);

  // Update graph elements when document or filters change
  useEffect(() => {
    if (!cyRef.current || !document) return;

    const cy = cyRef.current;

    // Get nodes and edges
    let nodes = document.nodes;
    let edges = document.edges;

    // Apply view filter if selected
    if (selectedViewId) {
      const view = document.views?.find((v) => v.id === selectedViewId);
      if (view) {
        const filtered = applyViewFilter(nodes, edges, view);
        nodes = filtered.nodes;
        edges = filtered.edges;
      }
    }

    // Apply user filters
    const filtered = applyFilters(nodes, edges, {
      layers: enabledLayers,
      nodeKinds: enabledNodeKinds,
      edgeKinds: enabledEdgeKinds,
      tags: enabledTags,
    });

    // Transform to Cytoscape elements
    const elements = transformToElements(filtered.nodes, filtered.edges, schema, activeSessionNodeIds);

    // Determine if graph structure changed (nodes/edges added or removed)
    const newNodeIds = new Set(elements.nodes.map((n) => n.data.id as string));
    const newEdgeIds = new Set(elements.edges.map((e) => e.data.id as string));
    const oldNodeIds = new Set(cy.nodes().map((n) => n.id()));
    const oldEdgeIds = new Set(cy.edges().map((e) => e.id()));

    const structureChanged =
      newNodeIds.size !== oldNodeIds.size ||
      newEdgeIds.size !== oldEdgeIds.size ||
      [...newNodeIds].some((id) => !oldNodeIds.has(id)) ||
      [...newEdgeIds].some((id) => !oldEdgeIds.has(id));

    // Update graph
    cy.batch(() => {
      if (structureChanged) {
        cy.elements().remove();
        cy.add([...elements.nodes, ...elements.edges]);
      } else {
        // Structure unchanged — update data and classes in place
        for (const elDef of elements.nodes) {
          const ele = cy.getElementById(elDef.data.id as string);
          if (ele.length) {
            ele.data(elDef.data);
            const classes = (elDef.classes as string) || '';
            ele.classes(classes);
          }
        }
        for (const elDef of elements.edges) {
          const ele = cy.getElementById(elDef.data.id as string);
          if (ele.length) {
            ele.data(elDef.data);
          }
        }
      }
    });

    // Only run layout when structure changed
    if (structureChanged) {
      cy.layout(getDagreLayoutOptions() as cytoscape.LayoutOptions).run();
    }
  }, [
    document,
    schema,
    enabledLayers,
    enabledNodeKinds,
    enabledEdgeKinds,
    enabledTags,
    selectedViewId,
    activeSessionNodeIds,
  ]);

  // Handle search highlighting
  const searchQuery = useSelectionStore((state) => state.searchQuery);

  useEffect(() => {
    if (!cyRef.current) return;
    const cy = cyRef.current;

    cy.batch(() => {
      cy.elements().removeClass('search-match search-dimmed');

      const query = searchQuery.trim().toLowerCase();
      if (!query) return;

      // Dim everything first
      cy.elements().addClass('search-dimmed');

      // Match nodes: check id, label, kind, layer, type
      cy.nodes().forEach((node) => {
        const data = node.data();
        const searchable = [data.id, data.label, data.kind, data.layer, data.type]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (searchable.includes(query)) {
          node.removeClass('search-dimmed');
          node.addClass('search-match');
        }
      });

      // Match edges: check kind, label, source, target
      cy.edges().forEach((edge) => {
        const data = edge.data();
        const searchable = [data.kind, data.label, data.source, data.target]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (searchable.includes(query)) {
          edge.removeClass('search-dimmed');
          edge.addClass('search-match');
          // Also un-dim connected nodes so the edge context is visible
          edge.connectedNodes().removeClass('search-dimmed');
        }
      });
    });
  }, [searchQuery]);

  // Handle selection highlighting
  const selectedNodeIds = useSelectionStore((state) => state.selectedNodeIds);
  const selectedEdgeIndex = useSelectionStore((state) => state.selectedEdgeIndex);

  useEffect(() => {
    if (!cyRef.current) return;

    const cy = cyRef.current;

    cy.batch(() => {
      // Clear previous selection and highlight classes
      cy.elements().unselect();
      cy.elements().removeClass('faded highlighted neighbor-highlighted');

      if (selectedNodeIds.length > 0) {
        // Fade everything first
        cy.elements().addClass('faded');

        for (const nodeId of selectedNodeIds) {
          const node = cy.getElementById(nodeId);
          if (node.length > 0) {
            // Un-fade and highlight the selected node
            node.removeClass('faded');
            node.select();

            // Highlight connected edges
            const connectedEdges = node.connectedEdges();
            connectedEdges.removeClass('faded');
            connectedEdges.addClass('highlighted');

            // Highlight neighbor nodes
            const neighbors = node.neighborhood('node');
            neighbors.removeClass('faded');
            neighbors.addClass('neighbor-highlighted');
          }
        }
      }

      if (selectedEdgeIndex !== null && document) {
        const edge = document.edges[selectedEdgeIndex];
        if (edge) {
          const cyEdge = cy.edges().filter((e: EdgeSingular) => {
            const data = e.data();
            return data.source === edge.from && data.target === edge.to && data.kind === edge.kind;
          });
          if (cyEdge.length > 0) {
            // Fade everything first
            cy.elements().addClass('faded');

            // Un-fade and highlight the edge
            cyEdge.removeClass('faded');
            cyEdge.addClass('highlighted');
            cyEdge.select();

            // Highlight connected nodes
            const connectedNodes = cyEdge.connectedNodes();
            connectedNodes.removeClass('faded');
            connectedNodes.addClass('neighbor-highlighted');
          }
        }
      }
    });
  }, [selectedNodeIds, selectedEdgeIndex, document]);

  // Expose methods for external control
  const fitGraph = useCallback(() => {
    cyRef.current?.fit(undefined, 50);
  }, []);

  const centerGraph = useCallback(() => {
    cyRef.current?.center();
  }, []);

  const runLayout = useCallback((layoutName: string = 'dagre') => {
    if (!cyRef.current) return;

    let options: cytoscape.LayoutOptions;
    switch (layoutName) {
      case 'dagre':
        options = getDagreLayoutOptions() as cytoscape.LayoutOptions;
        break;
      case 'elk':
        options = {
          name: 'elk',
          elk: {
            algorithm: 'layered',
            'elk.direction': 'DOWN',
            'elk.spacing.nodeNode': 40,
            'elk.layered.spacing.nodeNodeBetweenLayers': 60,
            'elk.layered.spacing.edgeNodeBetweenLayers': 30,
            'elk.edgeRouting': 'ORTHOGONAL',
          },
          fit: true,
          padding: 30,
          animate: true,
          animationDuration: 300,
        } as cytoscape.LayoutOptions;
        break;
      case 'klay':
        options = {
          name: 'klay',
          klay: {
            direction: 'DOWN',
            spacing: 40,
            nodeLayering: 'NETWORK_SIMPLEX',
            edgeRouting: 'ORTHOGONAL',
            thoroughness: 7,
          },
          fit: true,
          padding: 30,
          animate: true,
          animationDuration: 300,
        } as cytoscape.LayoutOptions;
        break;
      case 'fcose':
        options = {
          name: 'fcose',
          quality: 'proof',
          animate: true,
          animationDuration: 300,
          fit: true,
          padding: 30,
          nodeSeparation: 75,
          idealEdgeLength: 100,
          edgeElasticity: 0.45,
          nestingFactor: 0.1,
          gravity: 0.25,
          gravityRange: 3.8,
          numIter: 2500,
          nodeRepulsion: 4500,
        } as cytoscape.LayoutOptions;
        break;
      case 'cose-bilkent':
        options = {
          name: 'cose-bilkent',
          animate: 'end',
          animationDuration: 300,
          fit: true,
          padding: 30,
          nodeRepulsion: 4500,
          idealEdgeLength: 100,
          edgeElasticity: 0.45,
          nestingFactor: 0.1,
          gravity: 0.25,
          numIter: 2500,
          tile: true,
          tilingPaddingVertical: 10,
          tilingPaddingHorizontal: 10,
        } as cytoscape.LayoutOptions;
        break;
      case 'cola':
        options = {
          name: 'cola',
          animate: true,
          maxSimulationTime: 3000,
          fit: true,
          padding: 30,
          nodeSpacing: 30,
          edgeLength: 120,
          convergenceThreshold: 0.01,
          avoidOverlap: true,
        } as cytoscape.LayoutOptions;
        break;
      case 'grid':
        options = { name: 'grid', fit: true, padding: 30, avoidOverlap: true, animate: true, animationDuration: 300 } as cytoscape.LayoutOptions;
        break;
      case 'circle':
        options = { name: 'circle', fit: true, padding: 30, avoidOverlap: true, animate: true, animationDuration: 300 } as cytoscape.LayoutOptions;
        break;
      case 'concentric':
        options = { name: 'concentric', fit: true, padding: 30, avoidOverlap: true, animate: true, animationDuration: 300 } as cytoscape.LayoutOptions;
        break;
      default:
        options = getDagreLayoutOptions() as cytoscape.LayoutOptions;
    }

    cyRef.current.layout(options).run();
  }, []);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full bg-gray-900" />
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
          defaultValue="dagre"
          className="px-3 py-1.5 bg-gray-800 text-gray-200 text-sm rounded hover:bg-gray-700 transition-colors"
        >
          <optgroup label="Hierarchical">
            <option value="dagre">Dagre</option>
            <option value="elk">ELK</option>
            <option value="klay">Klay</option>
          </optgroup>
          <optgroup label="Force-directed">
            <option value="fcose">fCoSE</option>
            <option value="cose-bilkent">CoSE Bilkent</option>
            <option value="cola">Cola</option>
          </optgroup>
          <optgroup label="Basic">
            <option value="grid">Grid</option>
            <option value="circle">Circle</option>
            <option value="concentric">Concentric</option>
          </optgroup>
        </select>
      </div>
    </div>
  );
}
