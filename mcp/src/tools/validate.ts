import { z } from 'zod';
import type { Tool } from '../types.js';
import { validateDocumentDetailed } from '../../../src/lib/yaml/parser';
import { validateNode, validateEdge } from '../../../src/lib/validation/validator';
import { evaluateRules } from '../../../src/lib/rules/engine';
import { resolveSchema } from '../../../src/lib/schema/resolver';
import type { Node, Edge } from '../../../src/types/archigraph';

export const validateTools: Tool[] = [
  {
    name: 'validate_graph',
    description: 'Validate the workspace: structural errors, dangling edges, missing required fields per kind, and rules engine violations. Returns errors and warnings grouped by severity.',
    inputSchema: {
      includeWarnings: z.boolean().optional().default(true).describe('Include non-blocking warnings'),
    },
    handler: async (ws, args) => {
      const doc = ws.readDocument();
      const schemaRaw = ws.readSchema();

      const structural = validateDocumentDetailed(doc);
      const fieldErrors: Array<{ entityType: string; entityId: string; message: string; severity: string }> = [];
      const ruleViolations = evaluateRules(doc.nodes, doc.edges, doc.rules ?? []);

      if (schemaRaw) {
        const resolved = resolveSchema(schemaRaw);
        const nodeIds = new Set(doc.nodes.map((n: Node) => n.id));
        for (const node of doc.nodes as Node[]) {
          for (const err of validateNode(node, resolved)) {
            fieldErrors.push({
              entityType: err.entityType,
              entityId: err.entityId,
              message: err.message,
              severity: err.severity,
            });
          }
        }
        for (let i = 0; i < doc.edges.length; i++) {
          const edge = doc.edges[i] as Edge;
          for (const err of validateEdge(edge, i, resolved, nodeIds, doc.nodes)) {
            fieldErrors.push({
              entityType: err.entityType,
              entityId: err.entityId,
              message: err.message,
              severity: err.severity,
            });
          }
        }
      }

      const report = {
        errors: structural.errors,
        fieldErrors: fieldErrors.filter((e) => e.severity === 'error'),
        ruleViolations: ruleViolations.filter((v) => v.severity === 'error'),
        ...(args.includeWarnings !== false ? {
          warnings: structural.warnings,
          fieldWarnings: fieldErrors.filter((e) => e.severity === 'warning'),
          ruleWarnings: ruleViolations.filter((v) => v.severity !== 'error'),
        } : {}),
      };

      const totalErrors = report.errors.length + report.fieldErrors.length + report.ruleViolations.length;
      return {
        content: [{ type: 'text' as const, text: JSON.stringify(report, null, 2) }],
        isError: totalErrors > 0,
      };
    },
  },
];
