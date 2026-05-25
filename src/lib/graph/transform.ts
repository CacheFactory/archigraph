import type { Node, Edge, View } from '../../types/archigraph';
import type { ResolvedSchema } from '../../types/schema';
import type { ElementDefinition } from 'cytoscape';
import { isNodeImplementable } from '../schema/implementable';

export interface GraphElements {
  nodes: ElementDefinition[];
  edges: ElementDefinition[];
}

/**
 * Transform ArchiGraph nodes and edges to Cytoscape elements
 */
export function transformToElements(
  nodes: Node[],
  edges: Edge[],
  schema?: ResolvedSchema,
  activeSessionNodeIds?: Set<string>
): GraphElements {
  const cytoscapeNodes: ElementDefinition[] = nodes.map((node) => {
    const { id, name, kind, layer, type, ...rest } = node;
    const classes = [kind, layer].filter(Boolean);
    if (schema?.nodeKinds[kind]?.recursive) {
      classes.push('recursive');
    }
    if (schema && isNodeImplementable(node, schema)) {
      classes.push('implementable');
    }
    if (activeSessionNodeIds?.has(id)) {
      classes.push('has-active-session');
    }
    return {
      data: {
        ...rest,
        id,
        label: name || id,
        kind,
        layer,
        type,
      },
      classes: classes.join(' '),
    };
  });

  const cytoscapeEdges: ElementDefinition[] = edges.map((edge, index) => {
    const { from, to, kind, layer, type, ...rest } = edge;
    return {
      data: {
        ...rest,
        id: `edge-${index}-${from}-${to}`,
        source: from,
        target: to,
        label: kind,
        kind,
        layer,
        type,
      },
      classes: [kind, layer].filter(Boolean).join(' '),
    };
  });

  return {
    nodes: cytoscapeNodes,
    edges: cytoscapeEdges,
  };
}

/**
 * Apply a view filter to nodes and edges
 */
export function applyViewFilter(
  nodes: Node[],
  edges: Edge[],
  view: View
): { nodes: Node[]; edges: Edge[] } {
  const include = view.include;
  const exclude = view.exclude;

  // Filter nodes
  let filteredNodes = nodes.filter((node) => {
    // Include filter
    if (include) {
      if (include.nodes && include.nodes.length > 0) {
        if (!include.nodes.includes(node.id)) {
          return false;
        }
      }
      if (include.layers && include.layers.length > 0) {
        if (!include.layers.includes(node.layer)) {
          return false;
        }
      }
      if (include.kinds && include.kinds.length > 0) {
        if (!include.kinds.includes(node.kind)) {
          return false;
        }
      }
      if (include.tags && include.tags.length > 0) {
        if (!node.tags || !node.tags.some((t) => include.tags!.includes(t))) {
          return false;
        }
      }
    }

    // Exclude filter
    if (exclude) {
      if (exclude.nodes && exclude.nodes.includes(node.id)) {
        return false;
      }
      if (exclude.layers && exclude.layers.includes(node.layer)) {
        return false;
      }
      if (exclude.kinds && exclude.kinds.includes(node.kind)) {
        return false;
      }
      if (exclude.tags && node.tags) {
        if (node.tags.some((t) => exclude.tags!.includes(t))) {
          return false;
        }
      }
    }

    return true;
  });

  // Get set of visible node IDs
  const visibleNodeIds = new Set(filteredNodes.map((n) => n.id));

  // Filter edges - only include edges where both endpoints are visible
  let filteredEdges = edges.filter((edge) => {
    if (!visibleNodeIds.has(edge.from) || !visibleNodeIds.has(edge.to)) {
      return false;
    }

    // Apply include/exclude filters to edges
    if (include) {
      if (include.layers && include.layers.length > 0 && edge.layer) {
        if (!include.layers.includes(edge.layer)) {
          return false;
        }
      }
    }

    if (exclude) {
      if (exclude.layers && edge.layer && exclude.layers.includes(edge.layer)) {
        return false;
      }
    }

    return true;
  });

  return { nodes: filteredNodes, edges: filteredEdges };
}

export interface FilterState {
  layers: Set<string>;
  nodeKinds: Set<string>;
  edgeKinds: Set<string>;
  tags: Set<string>;
}

/**
 * Apply user filters to nodes and edges
 */
export function applyFilters(
  nodes: Node[],
  edges: Edge[],
  filters: FilterState
): { nodes: Node[]; edges: Edge[] } {
  // Filter nodes by layer, kind, and tags
  const filteredNodes = nodes.filter((node) => {
    if (!filters.layers.has(node.layer)) {
      return false;
    }
    if (!filters.nodeKinds.has(node.kind)) {
      return false;
    }
    // Tag filter: if any tags are enabled, node must have at least one enabled tag
    // Nodes with no tags pass through when tag filtering is active (they aren't excluded)
    if (filters.tags.size > 0 && node.tags && node.tags.length > 0) {
      if (!node.tags.some((t) => filters.tags.has(t))) {
        return false;
      }
    }
    return true;
  });

  // Get visible node IDs
  const visibleNodeIds = new Set(filteredNodes.map((n) => n.id));

  // Filter edges
  const filteredEdges = edges.filter((edge) => {
    // Both endpoints must be visible
    if (!visibleNodeIds.has(edge.from) || !visibleNodeIds.has(edge.to)) {
      return false;
    }
    // Edge kind must be enabled
    if (!filters.edgeKinds.has(edge.kind)) {
      return false;
    }
    return true;
  });

  return { nodes: filteredNodes, edges: filteredEdges };
}

/**
 * Get all unique values from the document for filter options
 */
export function extractFilterOptions(
  nodes: Node[],
  edges: Edge[]
): {
  layers: string[];
  nodeKinds: string[];
  edgeKinds: string[];
  tags: string[];
} {
  const layers = new Set<string>();
  const nodeKinds = new Set<string>();
  const edgeKinds = new Set<string>();
  const tags = new Set<string>();

  for (const node of nodes) {
    layers.add(node.layer);
    nodeKinds.add(node.kind);
    if (node.tags) {
      for (const tag of node.tags) {
        tags.add(tag);
      }
    }
  }

  for (const edge of edges) {
    edgeKinds.add(edge.kind);
    if (edge.layer) {
      layers.add(edge.layer);
    }
    if (edge.tags) {
      for (const tag of edge.tags) {
        tags.add(tag);
      }
    }
  }

  return {
    layers: Array.from(layers).sort(),
    nodeKinds: Array.from(nodeKinds).sort(),
    edgeKinds: Array.from(edgeKinds).sort(),
    tags: Array.from(tags).sort(),
  };
}
