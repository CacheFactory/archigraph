import type { Node, ArchiGraphDocument } from '../../types/archigraph';
import type { ResolvedSchema } from '../../types/schema';
import { getConnectedContext, formatEdgeDetail, formatNodeSummary } from './graphTraversal';
import { getNodeFieldValues, formatFieldValues } from './schemaFields';

/**
 * Generate an implementation prompt for a component node.
 * Uses schema-driven field lookups instead of hardcoded x.* paths.
 */
export function generateComponentPrompt(
  node: Node,
  document: ArchiGraphDocument,
  schema: ResolvedSchema,
): string {
  const ctx = getConnectedContext(node.id, document);

  // Categorize connected nodes dynamically by kind
  const incomingByKind = new Map<string, Node[]>();
  const outgoingByKind = new Map<string, Node[]>();

  for (const [, connNode] of ctx.connectedNodes) {
    const isIncoming = ctx.incomingEdges.some((e) => e.from === connNode.id);
    const isOutgoing = ctx.outgoingEdges.some((e) => e.to === connNode.id);

    if (isIncoming) {
      const arr = incomingByKind.get(connNode.kind) || [];
      arr.push(connNode);
      incomingByKind.set(connNode.kind, arr);
    }
    if (isOutgoing) {
      const arr = outgoingByKind.get(connNode.kind) || [];
      arr.push(connNode);
      outgoingByKind.set(connNode.kind, arr);
    }
  }

  const renderedEdgeIds = new Set<string>();

  // Build the prompt
  let prompt = `# Implementation Requirements: ${node.name || node.id}\n\n`;

  // Component overview
  prompt += `## Component Overview\n`;
  prompt += `- **Name**: ${node.name || node.id}\n`;
  prompt += `- **ID**: ${node.id}\n`;
  prompt += `- **Type**: ${node.type || 'unspecified'}\n`;
  prompt += `- **Layer**: ${node.layer}\n`;
  if (node.tags && node.tags.length > 0) {
    prompt += `- **Tags**: ${node.tags.join(', ')}\n`;
  }

  // Owners
  if (node.owners && node.owners.length > 0) {
    const ownerNames = node.owners.map((o) =>
      typeof o === 'string' ? o : o.name || o.id
    );
    prompt += `- **Owners**: ${ownerNames.join(', ')}\n`;
  }

  // Schema-driven extension fields
  const nodeFields = getNodeFieldValues(node, schema);
  if (nodeFields.length > 0) {
    prompt += `\n### Extension Fields\n`;
    prompt += formatFieldValues(nodeFields);
  }

  // Links
  if (node.links && Object.keys(node.links).length > 0) {
    prompt += `\n### Links\n`;
    for (const [key, value] of Object.entries(node.links)) {
      prompt += `- ${key}: ${value}\n`;
    }
  }

  // Render connected node groups dynamically
  const renderGroup = (heading: string, nodes: Node[], direction: 'upstream' | 'downstream') => {
    if (nodes.length === 0) return;

    const kindLabel = schema.nodeKinds[nodes[0].kind]?.label || nodes[0].kind;
    prompt += `\n## ${heading}: ${kindLabel}\n\n`;

    for (const n of nodes) {
      prompt += formatNodeSummary(n, schema);
      if (n.properties && Object.keys(n.properties).length > 0) {
        for (const [key, value] of Object.entries(n.properties)) {
          prompt += `  - ${key}: ${String(value)}\n`;
        }
      }
      if (n.locator) {
        if (n.locator.path) prompt += `  - Path: \`${n.locator.path}\``;
        if (n.locator.line_start) {
          prompt += `:${n.locator.line_start}`;
          if (n.locator.line_end) prompt += `-${n.locator.line_end}`;
        }
        prompt += '\n';
      }
    }

    // Show related edges
    const nodeIds = new Set(nodes.map((n) => n.id));
    const relatedEdges = direction === 'upstream'
      ? ctx.incomingEdges.filter((e) => nodeIds.has(e.from))
      : ctx.outgoingEdges.filter((e) => nodeIds.has(e.to));
    const reverseEdges = direction === 'upstream'
      ? ctx.outgoingEdges.filter((e) => nodeIds.has(e.to))
      : ctx.incomingEdges.filter((e) => nodeIds.has(e.from));

    const allRelated = [...relatedEdges, ...reverseEdges];
    if (allRelated.length > 0) {
      prompt += `\n**Connection details:**\n`;
      for (const edge of allRelated) {
        const edgeKey = `${edge.kind}|${edge.from}|${edge.to}|${edge.layer || ''}`;
        if (!renderedEdgeIds.has(edgeKey)) {
          prompt += formatEdgeDetail(edge, ctx.connectedNodes, schema);
          renderedEdgeIds.add(edgeKey);
        }
      }
    }
    prompt += '\n';
  };

  // Render upstream groups
  for (const [, nodes] of incomingByKind) {
    renderGroup('Upstream', nodes, 'upstream');
  }

  // Render downstream groups (skip if already shown upstream)
  for (const [, nodes] of outgoingByKind) {
    const filtered = nodes.filter((n) => !incomingByKind.has(n.kind) || !incomingByKind.get(n.kind)?.some((u) => u.id === n.id));
    if (filtered.length > 0) {
      renderGroup('Downstream', filtered, 'downstream');
    }
  }

  // Remaining unrendered edges
  const allEdges = [...ctx.incomingEdges, ...ctx.outgoingEdges];
  const unrenderedEdges = allEdges.filter((e) => {
    const edgeKey = `${e.kind}|${e.from}|${e.to}|${e.layer || ''}`;
    return !renderedEdgeIds.has(edgeKey);
  });
  if (unrenderedEdges.length > 0) {
    prompt += `## Other Edges\n\n`;
    for (const edge of unrenderedEdges) {
      const edgeKey = `${edge.kind}|${edge.from}|${edge.to}|${edge.layer || ''}`;
      if (!renderedEdgeIds.has(edgeKey)) {
        prompt += formatEdgeDetail(edge, ctx.connectedNodes, schema);
        renderedEdgeIds.add(edgeKey);
      }
    }
    prompt += '\n';
  }

  // Implementation instructions
  prompt += `## Implementation Instructions\n\n`;
  prompt += `Implement the **${node.name || node.id}** component based on the architecture defined above.\n\n`;
  prompt += `Requirements:\n`;

  // Count connected nodes by direction
  const totalUpstream = Array.from(incomingByKind.values()).reduce((sum, arr) => sum + arr.length, 0);
  const totalDownstream = Array.from(outgoingByKind.values()).reduce((sum, arr) => sum + arr.length, 0);

  if (totalUpstream > 0) {
    prompt += `- Handle incoming connections from ${totalUpstream} upstream node(s) as described.\n`;
  }
  if (totalDownstream > 0) {
    prompt += `- Integrate with ${totalDownstream} downstream node(s) as described.\n`;
  }

  // Check if any non-trivial field values exist (dynamic instead of hardcoded 'pii' check)
  if (nodeFields.length > 0) {
    prompt += `- Respect all extension field constraints listed above.\n`;
  }

  prompt += `- Follow the authentication and authorization patterns specified in the edge details.\n`;
  prompt += `- Ensure encryption in transit for all network communications.\n`;

  return prompt;
}
