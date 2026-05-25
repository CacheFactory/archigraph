import type { ResolvedSchema, ConnectionRules } from '../../types/schema';
import type { Node, Edge, ValidationError } from '../../types/archigraph';

/**
 * Check if a connection is valid according to the schema's connection rules
 *
 * @param edgeKind - The kind of edge
 * @param fromNodeKind - The kind of the source node
 * @param toNodeKind - The kind of the target node
 * @param connectionRules - The connection rules from the schema
 * @returns true if the connection is valid (or no rules exist), false otherwise
 */
export function isConnectionValid(
  edgeKind: string,
  fromNodeKind: string,
  toNodeKind: string,
  connectionRules: ConnectionRules
): boolean {
  const rules = connectionRules[edgeKind];

  // If no rules are defined for this edge kind, allow the connection
  if (!rules || rules.length === 0) {
    return true;
  }

  // Check if any rule permits this connection
  return rules.some(
    (rule) =>
      rule.from.includes(fromNodeKind) && rule.to.includes(toNodeKind)
  );
}

/**
 * Get valid target node kinds for a given edge kind and source node kind
 *
 * @param edgeKind - The kind of edge
 * @param fromNodeKind - The kind of the source node
 * @param connectionRules - The connection rules from the schema
 * @param allNodeKinds - All available node kinds
 * @returns Array of valid target node kind IDs
 */
export function getValidTargetKinds(
  edgeKind: string,
  fromNodeKind: string,
  connectionRules: ConnectionRules,
  allNodeKinds: string[]
): string[] {
  const rules = connectionRules[edgeKind];

  // If no rules are defined, all node kinds are valid
  if (!rules || rules.length === 0) {
    return allNodeKinds;
  }

  // Collect all target kinds from rules where fromNodeKind matches
  const validKinds = new Set<string>();
  for (const rule of rules) {
    if (rule.from.includes(fromNodeKind)) {
      for (const toKind of rule.to) {
        validKinds.add(toKind);
      }
    }
  }

  // If no rules match the source node kind, check if wildcard rules exist
  if (validKinds.size === 0) {
    // No matching rules - allow all (permissive mode)
    return allNodeKinds;
  }

  return Array.from(validKinds);
}

/**
 * Get valid source node kinds for a given edge kind and target node kind
 *
 * @param edgeKind - The kind of edge
 * @param toNodeKind - The kind of the target node
 * @param connectionRules - The connection rules from the schema
 * @param allNodeKinds - All available node kinds
 * @returns Array of valid source node kind IDs
 */
export function getValidSourceKinds(
  edgeKind: string,
  toNodeKind: string,
  connectionRules: ConnectionRules,
  allNodeKinds: string[]
): string[] {
  const rules = connectionRules[edgeKind];

  // If no rules are defined, all node kinds are valid
  if (!rules || rules.length === 0) {
    return allNodeKinds;
  }

  // Collect all source kinds from rules where toNodeKind matches
  const validKinds = new Set<string>();
  for (const rule of rules) {
    if (rule.to.includes(toNodeKind)) {
      for (const fromKind of rule.from) {
        validKinds.add(fromKind);
      }
    }
  }

  // If no rules match the target node kind, allow all (permissive mode)
  if (validKinds.size === 0) {
    return allNodeKinds;
  }

  return Array.from(validKinds);
}

/**
 * Filter nodes to only those with kinds that can be targets for a given edge
 *
 * @param edgeKind - The kind of edge
 * @param fromNode - The source node
 * @param allNodes - All available nodes
 * @param connectionRules - The connection rules from the schema
 * @returns Array of nodes that can be valid targets
 */
export function filterValidTargetNodes(
  edgeKind: string,
  fromNode: Node,
  allNodes: Node[],
  connectionRules: ConnectionRules
): Node[] {
  const validTargetKinds = getValidTargetKinds(
    edgeKind,
    fromNode.kind,
    connectionRules,
    [...new Set(allNodes.map((n) => n.kind))]
  );

  return allNodes.filter(
    (node) =>
      node.id !== fromNode.id && // Can't connect to self
      validTargetKinds.includes(node.kind)
  );
}

/**
 * Validate an edge against connection rules
 *
 * @param edge - The edge to validate
 * @param edgeIndex - The index of the edge in the document
 * @param nodes - All nodes in the document
 * @param schema - The resolved schema
 * @returns Validation errors if the connection is invalid
 */
export function validateEdgeConnection(
  edge: Edge,
  edgeIndex: number,
  nodes: Node[],
  schema: ResolvedSchema
): ValidationError[] {
  const errors: ValidationError[] = [];
  const edgeId = `edge-${edgeIndex}`;

  const fromNode = nodes.find((n) => n.id === edge.from);
  const toNode = nodes.find((n) => n.id === edge.to);

  // Can't validate if nodes aren't found (that's a different error)
  if (!fromNode || !toNode) {
    return errors;
  }

  const rules = schema.connectionRules[edge.kind];

  // If rules exist for this edge kind, check if the connection is valid
  if (rules && rules.length > 0) {
    const isValid = isConnectionValid(
      edge.kind,
      fromNode.kind,
      toNode.kind,
      schema.connectionRules
    );

    if (!isValid) {
      errors.push({
        path: 'connection',
        message: `Invalid connection: "${edge.kind}" edge cannot connect "${fromNode.kind}" to "${toNode.kind}"`,
        entityType: 'edge',
        entityId: edgeId,
        severity: 'error',
      });
    }
  }

  return errors;
}

/**
 * Get a human-readable description of valid connections for an edge kind
 *
 * @param edgeKind - The kind of edge
 * @param connectionRules - The connection rules from the schema
 * @returns A description of valid connections
 */
export function describeValidConnections(
  edgeKind: string,
  connectionRules: ConnectionRules
): string {
  const rules = connectionRules[edgeKind];

  if (!rules || rules.length === 0) {
    return 'Any connection is allowed';
  }

  const descriptions = rules.map((rule) => {
    const fromKinds = rule.from.join(', ');
    const toKinds = rule.to.join(', ');
    return `[${fromKinds}] -> [${toKinds}]`;
  });

  return descriptions.join(' OR ');
}
