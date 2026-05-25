import type { Node, ArchiGraphDocument } from '../../types/archigraph';
import type { ResolvedSchema } from '../../types/schema';
import { isNodeImplementable } from '../schema/implementable';
import { getConnectedContext, getTransitiveContext, formatEdgeDetail, formatNodeSummary } from './graphTraversal';
import { getNodeFieldValues, formatFieldValues, getEdgeKindsBySemantic } from './schemaFields';

/**
 * System prompt for AI-generated AGENTS.md files.
 * Instructs the model to produce raw markdown for any AI coding agent.
 */
export function generateBuildSystemPrompt(): string {
  return `You are a technical writer generating an AGENTS.md file — a comprehensive implementation specification for an AI coding agent. This file must contain **all the detail an agent needs** to implement this component without asking questions.

Output raw markdown only — no preamble, no wrapping code fences, no conversational text.

## What to Include

The AGENTS.md must be exhaustive. Every detail from the architecture that's relevant to this component must be captured. An agent reading this file should understand:

### 1. Component Identity & Purpose
- What this component is, its role in the system, and what problem it solves
- Its archigraph node ID (for \`@archigraph\` traceability comments)
- Its kind, type, layer, and tags — and what those mean in context

### 2. Every API It Exposes
For each interface/endpoint this component implements:
- HTTP method + path (e.g., \`POST /api/customers/{id}\`)
- Request body schema with field names, types, and validation rules
- Response schema with field names and types
- Authentication/authorization requirements (JWT, cookie, API key, etc.)
- Data classification (PII, internal, public)
- Error responses and status codes
- Rate limits or other constraints if known

### 3. Every API It Consumes
For each external service/API this component calls:
- The target component and its endpoint
- Protocol (HTTPS, gRPC, SQL, etc.)
- Auth mechanism used for the call
- What data is sent and received
- Whether this is a sibling implementation folder (\`../<id>/\`) or external

### 4. Data Operations
For each datastore this component reads from or writes to:
- Datastore name, type (postgres, redis, DynamoDB, etc.), and ID
- What data entities are read/written
- Query patterns (e.g., "SELECT customer by ID", "INSERT audit log")
- Data classification and encryption requirements
- Connection details if known (protocol, auth mechanism)

### 5. Event/Message Flows
- Events this component emits (to logging, message queues, event buses)
- Events this component subscribes to or consumes
- Message formats and schemas

### 6. Security Requirements
- Data classification for each data flow (PII, internal, public, etc.)
- Encryption requirements (at rest, in transit)
- Authentication mechanisms (what this component uses and what it validates)
- Trust boundaries this component sits within or crosses
- Authorization rules

### 7. Contained Sub-Components
If this component contains child nodes that don't have their own implementation folders:
- List every child with its full details (kind, type, purpose)
- The child's own external connections (what it calls, what calls it)
- How the child fits within this component's codebase

### 8. Dependencies & Dependents
- Upstream components that call this one (with connection details)
- Downstream components this one calls (with connection details)
- Which of these have sibling implementation folders (\`../<id>/\`)

### 9. Extension Fields (x.*)
All custom metadata from the architecture that's relevant:
- Protocol, auth mechanism, data classification on edges
- Domain-specific fields on this node (e.g., \`x.aws.service\`, \`x.api.path\`)
- Any metadata that constrains or informs the implementation

### 10. Getting Started & Context
At the top of the file, include:
- Note that the \`./CLAUDE.md\` in this folder is auto-loaded by Claude Code and contains ArchiGraph format conventions, traceability comments, and the architecture feedback loop — no need to repeat those details
- A pointer to the main archigraph: tell the agent to **read \`../../archigraph.yaml\`** for the full system architecture when they need details about connected components, edge properties, or system-wide context
- A pointer to the schema: tell the agent to **read \`../../schema.yaml\`** for the vocabulary (layers, kinds, fields)

## Writing Style

- Be **specific**: use concrete IDs, paths, field names, data types, and protocol details from the architecture
- Be **complete**: every edge, every field, every connection must be documented — do not summarize or skip details
- Be **structured**: use clear headings, bullet points, and tables so an agent can quickly find what it needs
- State **requirements**, not implementation choices — let the agent choose the framework, language patterns, and code structure
- Include the archigraph node ID prominently so the agent can add \`@archigraph\` traceability comments
- **No placeholders**: instruct the agent to build every feature fully — real working code, not TODO comments, placeholder functions, or stub implementations. Every API endpoint, database query, auth flow, validation rule, and error handler described in the spec must be implemented completely
- **Architecture feedback**: remind the agent that whenever their implementation adds, changes, or refines architecture (new dependencies, endpoints, config, env vars, table schemas, corrected protocols), they MUST update \`../../archigraph.yaml\` immediately — before or right after writing the corresponding code. The archigraph must always reflect the true state of the system.`;
}

/**
 * Format a contained child node with full detail for inclusion in the parent's prompt.
 */
function formatContainedNode(child: Node): string {
  let detail = `### ${child.name || child.id}\n`;
  detail += `- **ID**: \`${child.id}\`\n`;
  if (child.uuid) detail += `- **UUID**: \`${child.uuid}\`\n`;
  detail += `- **Kind**: ${child.kind}\n`;
  if (child.type) detail += `- **Type**: ${child.type}\n`;
  if (child.layer) detail += `- **Layer**: ${child.layer}\n`;
  if (child.tags && child.tags.length > 0) {
    detail += `- **Tags**: ${child.tags.join(', ')}\n`;
  }

  const x = child.x as Record<string, unknown> | undefined;
  if (x && Object.keys(x).length > 0) {
    detail += `- **Extension fields**: \`${JSON.stringify(x)}\`\n`;
  }

  if (child.properties && Object.keys(child.properties).length > 0) {
    for (const [key, value] of Object.entries(child.properties)) {
      detail += `- ${key}: ${String(value)}\n`;
    }
  }

  if (child.locator) {
    if (child.locator.uri) detail += `- URI: ${child.locator.uri}\n`;
    if (child.locator.path) detail += `- Path: ${child.locator.path}\n`;
  }

  return detail;
}

/**
 * Build the user message with full neighbor context for a node's AGENTS.md generation.
 */
export function generateBuildUserMessage(
  node: Node,
  document: ArchiGraphDocument,
  schema: ResolvedSchema,
): string {
  const ctx = getConnectedContext(node.id, document);

  // Identify contained non-implementable children (this node must implement them)
  const containmentKinds = getEdgeKindsBySemantic(schema, 'containment');
  const containedChildren: Node[] = [];
  const containedChildIds = new Set<string>();
  for (const edge of ctx.outgoingEdges) {
    if (containmentKinds.includes(edge.kind)) {
      const child = ctx.connectedNodes.get(edge.to);
      if (child && !isNodeImplementable(child, schema)) {
        containedChildren.push(child);
        containedChildIds.add(child.id);
      }
    }
  }

  // Gather transitive context for contained children (their edges to the outside world)
  const transitiveCtx = containedChildIds.size > 0
    ? getTransitiveContext(containedChildIds, node.id, document)
    : { edges: [] as import('../../types/archigraph').Edge[], nodes: new Map<string, Node>() };

  // Merge transitive nodes into the lookup map for edge formatting
  const allNodes = new Map(ctx.connectedNodes);
  for (const [id, n] of transitiveCtx.nodes) allNodes.set(id, n);

  // Categorize directly connected nodes by kind (excluding contained children)
  const incomingByKind = new Map<string, Node[]>();
  const outgoingByKind = new Map<string, Node[]>();
  const renderedEdgeIds = new Set<string>();

  for (const [, connNode] of ctx.connectedNodes) {
    if (containedChildIds.has(connNode.id)) continue;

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

  // Build set of implementable sibling IDs (for folder references)
  const implementableSiblingIds: string[] = [];
  for (const [, connNode] of ctx.connectedNodes) {
    if (connNode.id !== node.id && !containedChildIds.has(connNode.id) && isNodeImplementable(connNode, schema)) {
      implementableSiblingIds.push(connNode.id);
    }
  }

  let msg = `Generate an AGENTS.md for the following component. Be exhaustive — include every detail from the architecture. An AI agent reading this file must be able to fully implement the component without needing to ask clarifying questions.\n\n`;

  // Node details
  msg += `## Target Node\n`;
  msg += `- **Name**: ${node.name || node.id}\n`;
  msg += `- **ID**: \`${node.id}\`\n`;
  if (node.uuid) msg += `- **UUID**: \`${node.uuid}\`\n`;
  msg += `- **Kind**: ${node.kind}\n`;
  msg += `- **Layer**: ${node.layer}\n`;
  if (node.type) msg += `- **Type**: ${node.type}\n`;
  if (node.tags && node.tags.length > 0) {
    msg += `- **Tags**: ${node.tags.join(', ')}\n`;
  }
  if (node.owners && node.owners.length > 0) {
    const ownerNames = node.owners.map((o) =>
      typeof o === 'string' ? o : o.name || o.id
    );
    msg += `- **Owners**: ${ownerNames.join(', ')}\n`;
  }

  // Extension fields (schema-driven)
  const nodeFieldEntries = getNodeFieldValues(node, schema);
  if (nodeFieldEntries.length > 0) {
    msg += `\n### Extension Fields (x.*)\n`;
    msg += formatFieldValues(nodeFieldEntries);
  } else {
    const x = node.x as Record<string, unknown> | undefined;
    if (x && Object.keys(x).length > 0) {
      msg += `\n### Extension Fields (x.*)\n`;
      msg += `\`\`\`json\n${JSON.stringify(x, null, 2)}\n\`\`\`\n`;
    }
  }

  // Links
  if (node.links && Object.keys(node.links).length > 0) {
    msg += `\n### Links\n`;
    for (const [key, value] of Object.entries(node.links)) {
      msg += `- ${key}: ${value}\n`;
    }
  }

  // Locator
  if (node.locator) {
    msg += `\n### Locator\n`;
    if (node.locator.uri) msg += `- URI: ${node.locator.uri}\n`;
    if (node.locator.path) msg += `- Path: ${node.locator.path}\n`;
  }

  // Kind-specific build prompt from schema
  const kindDef = schema.nodeKinds[node.kind];
  if (kindDef?.buildPrompt) {
    msg += `\n## Implementation Guidance for "${kindDef.label}" Nodes\n\n`;
    msg += kindDef.buildPrompt + '\n';
  }

  // Document meta
  if (document.meta) {
    msg += `\n## System Context\n`;
    if (document.meta.system) msg += `- **System**: ${document.meta.system}\n`;
    if (document.meta.description) msg += `- **Description**: ${document.meta.description}\n`;
    if (document.meta.environment) msg += `- **Environments**: ${document.meta.environment.join(', ')}\n`;
  }

  // Contained children (non-implementable nodes this component must implement)
  if (containedChildren.length > 0) {
    msg += `\n## Contained Nodes (implement these)\n\n`;
    msg += `These nodes do NOT have their own implementation folders. This component must implement all of them.\n\n`;

    for (const child of containedChildren) {
      msg += formatContainedNode(child);

      // Show the child's external edges (from transitive context)
      const childEdges = transitiveCtx.edges.filter(
        (e) => e.from === child.id || e.to === child.id
      );
      if (childEdges.length > 0) {
        msg += `\n**Connections:**\n`;
        for (const edge of childEdges) {
          msg += formatEdgeDetail(edge, allNodes, schema);
        }
      }
      msg += '\n';
    }
  }

  // Helper to render a group of nodes with their edges
  const renderNodeGroup = (
    heading: string,
    nodes: Node[],
    direction: 'upstream' | 'downstream',
  ) => {
    if (nodes.length === 0) return;

    const kindLabel = schema.nodeKinds[nodes[0].kind]?.label || nodes[0].kind;
    msg += `\n## ${heading}: ${kindLabel} Nodes\n\n`;

    for (const n of nodes) {
      msg += formatNodeSummary(n, schema);
      if (n.locator) {
        if (n.locator.path) msg += `  - Path: \`${n.locator.path}\``;
        if (n.locator.line_start) {
          msg += `:${n.locator.line_start}`;
          if (n.locator.line_end) msg += `-${n.locator.line_end}`;
        }
        msg += '\n';
      }
      if (isNodeImplementable(n, schema)) {
        msg += `  - *Has implementation folder: \`../${n.id}/\`*\n`;
      }
      if (n.properties && Object.keys(n.properties).length > 0) {
        for (const [key, value] of Object.entries(n.properties)) {
          msg += `  - ${key}: ${String(value)}\n`;
        }
      }
    }

    // Show related edges
    const nodeIds = new Set(nodes.map((n) => n.id));
    const relatedEdges = direction === 'upstream'
      ? ctx.incomingEdges.filter((e) => nodeIds.has(e.from))
      : ctx.outgoingEdges.filter((e) => nodeIds.has(e.to));

    // Also include edges where these nodes are on the opposite side
    const reverseEdges = direction === 'upstream'
      ? ctx.outgoingEdges.filter((e) => nodeIds.has(e.to))
      : ctx.incomingEdges.filter((e) => nodeIds.has(e.from));

    const allRelated = [...relatedEdges, ...reverseEdges];
    if (allRelated.length > 0) {
      msg += `\n**Connection details:**\n`;
      for (const edge of allRelated) {
        const edgeKey = `${edge.kind}|${edge.from}|${edge.to}|${edge.layer || ''}`;
        if (!renderedEdgeIds.has(edgeKey)) {
          msg += formatEdgeDetail(edge, allNodes, schema);
          renderedEdgeIds.add(edgeKey);
        }
      }
    }
  };

  // Render upstream groups (by kind)
  for (const [, nodes] of incomingByKind) {
    renderNodeGroup('Upstream', nodes, 'upstream');
  }

  // Render downstream groups (by kind)
  for (const [, nodes] of outgoingByKind) {
    // Skip nodes already shown as upstream
    const filtered = nodes.filter((n) => !incomingByKind.has(n.kind) || !incomingByKind.get(n.kind)?.some((u) => u.id === n.id));
    if (filtered.length > 0) {
      renderNodeGroup('Downstream', filtered, 'downstream');
    }
  }

  // Remaining unrendered edges
  const allEdges = [...ctx.incomingEdges, ...ctx.outgoingEdges];
  const unrenderedEdges = allEdges.filter((e) => {
    const edgeKey = `${e.kind}|${e.from}|${e.to}|${e.layer || ''}`;
    return !renderedEdgeIds.has(edgeKey) && !containedChildIds.has(e.from) && !containedChildIds.has(e.to) && !containmentKinds.includes(e.kind);
  });
  if (unrenderedEdges.length > 0) {
    msg += `\n## Other Edges\n\n`;
    for (const edge of unrenderedEdges) {
      const edgeKey = `${edge.kind}|${edge.from}|${edge.to}|${edge.layer || ''}`;
      if (!renderedEdgeIds.has(edgeKey)) {
        msg += formatEdgeDetail(edge, allNodes, schema);
        renderedEdgeIds.add(edgeKey);
      }
    }
  }

  // Schema-defined fields applicable to this kind
  const kindFields = Object.entries(schema.fields).filter(([, field]) => {
    if (!field.appliesTo.nodes) return false;
    if (field.appliesTo.nodeKinds && !field.appliesTo.nodeKinds.includes(node.kind)) return false;
    return true;
  });
  if (kindFields.length > 0) {
    msg += `\n## Schema Fields for "${node.kind}" nodes\n\n`;
    for (const [key, field] of kindFields) {
      msg += `- \`${key}\`: ${field.label} (${field.type})`;
      if (field.required) msg += ' **[required]**';
      if (field.description) msg += ` — ${field.description}`;
      msg += '\n';
    }
  }

  // Reference info for the generated AGENTS.md
  msg += `\n---\n\n`;
  msg += `## Reference\n\n`;
  msg += `- This component's archigraph ID is \`${node.id}\`${node.uuid ? ` (uuid: \`${node.uuid}\`)` : ''}\n`;
  if (implementableSiblingIds.length > 0) {
    msg += `- Sibling implementation folders:\n`;
    for (const sibId of implementableSiblingIds) {
      const sibNode = allNodes.get(sibId);
      const label = sibNode ? (sibNode.name || sibId) : sibId;
      msg += `  - \`../${sibId}/\` — ${label}\n`;
    }
  }
  if (containedChildren.length > 0) {
    msg += `- This component contains ${containedChildren.length} child node(s) without their own folders — they must be implemented here: ${containedChildren.map((c) => `\`${c.id}\``).join(', ')}\n`;
  }
  msg += `\n## Important: Include These Instructions at the Top of the AGENTS.md\n\n`;
  msg += `The AGENTS.md must start with a "Getting Started" section that tells the AI agent to:\n`;
  msg += `1. **Read \`./AGENTS.md\`** (this file) fully before writing any code\n`;
  msg += `2. **Read \`../../archigraph.yaml\`** for the full system architecture — consult it whenever you need details about how this component connects to others, what edge properties exist, or how the overall system is structured\n`;
  msg += `3. **Read \`../../schema.yaml\`** for the vocabulary — layers, node kinds, edge kinds, custom fields, and validation rules\n`;
  msg += `\nNote: The \`./CLAUDE.md\` in this folder is automatically loaded by Claude Code and contains ArchiGraph format conventions, \`@archigraph\` traceability comment rules, and the architecture feedback loop principle. Do NOT repeat those details in the AGENTS.md — just focus on the implementation specification.\n`;

  return msg;
}
