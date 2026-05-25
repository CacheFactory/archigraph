import type { Node, ArchiGraphDocument } from '../../types/archigraph';
import type { ResolvedSchema } from '../../types/schema';
import { getConnectedContext, formatEdgeDetail, formatNodeSummary } from './graphTraversal';
import { getNodeFieldValues, getEdgeFieldValues, formatFieldValues, getEdgeKindsBySemantic } from './schemaFields';

/**
 * Generate an implementation prompt for a code node to inject into a Claude Code session.
 * Traverses implementation edges to targets, gathers each target's full connected context,
 * finds sibling code nodes in the same repo, and aggregates field requirements from all edges.
 */
export function generateDeployablePrompt(
  node: Node,
  document: ArchiGraphDocument,
  schema: ResolvedSchema,
): string {
  const ctx = getConnectedContext(node.id, document);

  // Find implementation targets using semantic lookup
  const implementationKinds = getEdgeKindsBySemantic(schema, 'implementation');
  const implementsEdges = ctx.outgoingEdges.filter((e) => implementationKinds.includes(e.kind));
  const implementationTargets: Node[] = [];
  for (const edge of implementsEdges) {
    const target = document.nodes.find((n) => n.id === edge.to);
    if (target) implementationTargets.push(target);
  }

  // Gather connected context for each target
  const targetContexts = implementationTargets.map((target) => ({
    target,
    context: getConnectedContext(target.id, document),
  }));

  // Find sibling code nodes in the same repo (by locator URI, not by kind name)
  const siblingCodeNodes: Node[] = [];
  if (node.locator?.uri) {
    for (const n of document.nodes) {
      if (n.id !== node.id && n.locator?.uri === node.locator.uri) {
        siblingCodeNodes.push(n);
      }
    }
  }

  // Aggregate field values from all connected edges (schema-driven)
  const fieldValueSets = new Map<string, Set<string>>();

  const allEdges = [...ctx.incomingEdges, ...ctx.outgoingEdges];
  for (const tc of targetContexts) {
    allEdges.push(...tc.context.incomingEdges, ...tc.context.outgoingEdges);
  }

  for (const edge of allEdges) {
    const fieldEntries = getEdgeFieldValues(edge, schema);
    for (const { key, value } of fieldEntries) {
      const set = fieldValueSets.get(key) || new Set<string>();
      set.add(String(value));
      fieldValueSets.set(key, set);
    }
  }

  // Build the prompt
  let prompt = `# ArchiGraph Context: ${node.name || node.id}\n\n`;
  prompt += `You are working on code that is part of a larger system described by an ArchiGraph architecture document. `;
  prompt += `Use this context to understand the system, its components, and the requirements for this code unit.\n\n`;

  // Code unit info
  prompt += `## Code Unit\n`;
  prompt += `- **Name**: ${node.name || node.id}\n`;
  prompt += `- **ID**: ${node.id}\n`;
  if (node.type) prompt += `- **Type**: ${node.type}\n`;
  prompt += `- **Layer**: ${node.layer}\n`;
  if (node.locator) {
    if (node.locator.uri) prompt += `- **Repository**: ${node.locator.uri}\n`;
    if (node.locator.path) prompt += `- **Path**: \`${node.locator.path}\`\n`;
    if (node.locator.symbol) prompt += `- **Symbol**: \`${node.locator.symbol}\`\n`;
    if (node.locator.line_start) {
      prompt += `- **Lines**: ${node.locator.line_start}`;
      if (node.locator.line_end) prompt += `-${node.locator.line_end}`;
      prompt += '\n';
    }
  }
  if (node.tags && node.tags.length > 0) {
    prompt += `- **Tags**: ${node.tags.join(', ')}\n`;
  }

  // Implementation targets
  if (implementationTargets.length > 0) {
    prompt += `\n## Implemented Targets\n\n`;
    prompt += `This code implements the following architecture components:\n\n`;

    for (const { target, context } of targetContexts) {
      prompt += `### ${target.name || target.id}\n`;
      prompt += `- **Kind**: ${target.kind}\n`;
      prompt += `- **Layer**: ${target.layer}\n`;
      if (target.type) prompt += `- **Type**: ${target.type}\n`;

      // Schema-driven node field values
      const targetFields = getNodeFieldValues(target, schema);
      if (targetFields.length > 0) {
        prompt += formatFieldValues(targetFields);
      }

      // Properties
      if (target.properties) {
        for (const [key, value] of Object.entries(target.properties)) {
          prompt += `- ${key}: ${String(value)}\n`;
        }
      }

      // Connected edges for this target
      const targetEdges = [...context.incomingEdges, ...context.outgoingEdges];
      if (targetEdges.length > 0) {
        prompt += `\n**Architecture connections:**\n`;
        for (const edge of targetEdges) {
          prompt += formatEdgeDetail(edge, context.connectedNodes, schema);
        }
      }

      // Connected nodes (exclude nodes with locators as they're "code" traceability)
      const connectedNonCode = Array.from(context.connectedNodes.values()).filter(
        (n) => !n.locator
      );
      if (connectedNonCode.length > 0) {
        prompt += `\n**Connected components:**\n`;
        for (const n of connectedNonCode) {
          prompt += formatNodeSummary(n, schema);
        }
      }

      prompt += '\n';
    }
  }

  // Sibling code in the same repo
  if (siblingCodeNodes.length > 0) {
    prompt += `## Sibling Code (Same Repository)\n\n`;
    for (const sib of siblingCodeNodes) {
      prompt += `- **${sib.name || sib.id}**`;
      if (sib.type) prompt += ` (${sib.type})`;
      if (sib.locator?.path) prompt += ` - \`${sib.locator.path}\``;
      if (sib.locator?.line_start) {
        prompt += `:${sib.locator.line_start}`;
        if (sib.locator?.line_end) prompt += `-${sib.locator.line_end}`;
      }
      prompt += '\n';
    }
    prompt += '\n';
  }

  // Aggregated field requirements (schema-driven)
  if (fieldValueSets.size > 0) {
    prompt += `## Edge Field Requirements\n\n`;
    for (const [key, values] of fieldValueSets) {
      const fieldDef = schema.fields[key];
      const label = fieldDef?.label || key;
      prompt += `- **${label}**: ${Array.from(values).join(', ')}\n`;
    }
    prompt += '\n';
  }

  // System context
  if (document.meta) {
    prompt += `## System Context\n`;
    if (document.meta.system) prompt += `- **System**: ${document.meta.system}\n`;
    if (document.meta.description) prompt += `- **Description**: ${document.meta.description}\n`;
    if (document.meta.environment) prompt += `- **Environment**: ${document.meta.environment.join(', ')}\n`;
    prompt += '\n';
  }

  // Implementation guidance
  prompt += `## Implementation Guidance\n\n`;
  prompt += `Use the architecture context above to inform your implementation. Key points:\n`;
  if (implementationTargets.length > 0) {
    prompt += `- This code implements ${implementationTargets.length} architecture target(s). Ensure the implementation matches the specified interfaces and contracts.\n`;
  }

  // Check for sensitive data fields dynamically
  const sensitiveValues = new Set<string>();
  for (const [key, values] of fieldValueSets) {
    const fieldDef = schema.fields[key];
    if (fieldDef?.enum) {
      // Check if any collected values are non-trivial (not 'none' or 'internal')
      for (const v of values) {
        if (v !== 'none' && v !== 'internal' && v !== '' && v !== 'false') {
          sensitiveValues.add(v);
        }
      }
    }
  }
  if (sensitiveValues.size > 0) {
    prompt += `- **Sensitive data handling may be required** based on edge field values. Follow appropriate security practices.\n`;
  }

  prompt += `- Follow the edge detail contracts (protocols, request/response formats) as defined above.\n`;

  return prompt;
}
