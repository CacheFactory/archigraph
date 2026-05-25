import type { Node, Edge, ArchiGraphDocument } from '../../types/archigraph';
import type { ResolvedSchema } from '../../types/schema';
import { getNodeFieldValues, getEdgeFieldValues, formatFieldValues } from './schemaFields';

export interface ConnectedContext {
  incomingEdges: Edge[];
  outgoingEdges: Edge[];
  connectedNodes: Map<string, Node>;
}

/**
 * Gather all edges and nodes connected to a given node
 */
export function getConnectedContext(
  nodeId: string,
  document: ArchiGraphDocument
): ConnectedContext {
  const incomingEdges: Edge[] = [];
  const outgoingEdges: Edge[] = [];
  const connectedNodes = new Map<string, Node>();

  for (const edge of document.edges) {
    if (edge.from === nodeId) {
      outgoingEdges.push(edge);
      const target = document.nodes.find((n) => n.id === edge.to);
      if (target) connectedNodes.set(target.id, target);
    }
    if (edge.to === nodeId) {
      incomingEdges.push(edge);
      const source = document.nodes.find((n) => n.id === edge.from);
      if (source) connectedNodes.set(source.id, source);
    }
  }

  return { incomingEdges, outgoingEdges, connectedNodes };
}

/**
 * Format an edge with its HTTP/data details for the prompt.
 * When schema is provided, uses dynamic field lookups instead of hardcoded x.* paths.
 */
export function formatEdgeDetail(edge: Edge, nodes: Map<string, Node>, schema?: ResolvedSchema): string {
  const fromNode = nodes.get(edge.from);
  const toNode = nodes.get(edge.to);
  const fromLabel = fromNode?.name || edge.from;
  const toLabel = toNode?.name || edge.to;

  let detail = `- **${edge.kind}**: ${fromLabel} -> ${toLabel}`;
  if (edge.uuid) detail += ` [uuid: ${edge.uuid}]`;
  if (edge.layer) detail += ` (layer: ${edge.layer})`;
  detail += '\n';

  // Semantics
  if (edge.semantics) {
    if (edge.semantics.operation) {
      detail += `  - Operation: \`${edge.semantics.operation}\`\n`;
    }
    if (edge.semantics.description) {
      detail += `  - ${edge.semantics.description}\n`;
    }
  }

  // Extension fields: schema-driven or fallback
  if (schema) {
    const fieldEntries = getEdgeFieldValues(edge, schema);
    detail += formatFieldValues(fieldEntries);
  } else {
    const x = edge.x as Record<string, unknown> | undefined;
    if (x) {
      detail += `  - Extension fields: \`${JSON.stringify(x)}\`\n`;
    }
  }

  // Request/response data
  if (edge.data) {
    const req = edge.data.request;
    const res = edge.data.response;

    if (req) {
      const method = (req as Record<string, unknown>).method;
      const path = (req as Record<string, unknown>).path;
      const body = (req as Record<string, unknown>).body;
      const queryParams = (req as Record<string, unknown>).queryParams;
      const pathParams = (req as Record<string, unknown>).pathParams;
      const contentType = (req as Record<string, unknown>).contentType;

      if (method && path) {
        detail += `  - Request: \`${method} ${path}\`\n`;
      }
      if (contentType) detail += `  - Content-Type: ${contentType}\n`;
      if (pathParams) detail += `  - Path params: ${JSON.stringify(pathParams)}\n`;
      if (queryParams) detail += `  - Query params: ${JSON.stringify(queryParams)}\n`;
      if (body) detail += `  - Body: \`${JSON.stringify(body)}\`\n`;
    }

    if (res) {
      const status = (res as Record<string, unknown>).status;
      const body = (res as Record<string, unknown>).body;
      if (status) detail += `  - Response status: ${status}\n`;
      if (body) detail += `  - Response body: \`${JSON.stringify(body)}\`\n`;
    }

    if (edge.data.queries) {
      for (const q of edge.data.queries) {
        detail += `  - Query: \`${q}\`\n`;
      }
    }
    if (edge.data.query) {
      detail += `  - Query: \`${edge.data.query}\`\n`;
    }
  }

  return detail;
}

/**
 * Gather edges and connected nodes for a set of child node IDs (one-hop from each child).
 * Excludes edges back to the parent and edges between the children themselves.
 */
export function getTransitiveContext(
  childIds: Set<string>,
  parentId: string,
  document: ArchiGraphDocument,
): { edges: Edge[]; nodes: Map<string, Node> } {
  const edges: Edge[] = [];
  const nodes = new Map<string, Node>();

  for (const edge of document.edges) {
    const fromIsChild = childIds.has(edge.from);
    const toIsChild = childIds.has(edge.to);

    // Skip edges between parent and children (already known)
    if (edge.from === parentId || edge.to === parentId) continue;
    // Skip edges between children themselves
    if (fromIsChild && toIsChild) continue;

    if (fromIsChild || toIsChild) {
      edges.push(edge);
      const otherId = fromIsChild ? edge.to : edge.from;
      if (!childIds.has(otherId) && otherId !== parentId) {
        const otherNode = document.nodes.find((n) => n.id === otherId);
        if (otherNode) nodes.set(otherNode.id, otherNode);
      }
    }
  }

  return { edges, nodes };
}

/**
 * Format a connected node summary.
 * When schema is provided, uses dynamic field lookups instead of hardcoded x.* paths.
 */
export function formatNodeSummary(node: Node, schema?: ResolvedSchema): string {
  let summary = `- **${node.name || node.id}** (id: \`${node.id}\`, kind: ${node.kind}, layer: ${node.layer}`;
  if (node.type) summary += `, type: ${node.type}`;
  summary += ')\n';

  if (node.tags && node.tags.length > 0) {
    summary += `  - Tags: ${node.tags.join(', ')}\n`;
  }

  if (schema) {
    const fieldEntries = getNodeFieldValues(node, schema);
    summary += formatFieldValues(fieldEntries);
  } else {
    const x = node.x as Record<string, unknown> | undefined;
    if (x && Object.keys(x).length > 0) {
      summary += `  - Extension fields: \`${JSON.stringify(x)}\`\n`;
    }
  }

  return summary;
}
