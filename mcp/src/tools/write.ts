import { z } from 'zod';
import type { Tool } from '../types.js';
import type { EditOperation } from '../../../src/lib/ai/operations';

const nodeShape = {
  id: z.string().describe('Dot-separated id, e.g. "svc.auth"'),
  kind: z.string().describe('Node kind from schema.yaml'),
  layer: z.string().describe('Layer from schema.yaml'),
  name: z.string().optional(),
  type: z.string().optional(),
  tags: z.array(z.string()).optional(),
  implementable: z.boolean().optional(),
  x: z.record(z.any()).optional().describe('Extension fields bag per schema'),
};

const edgeShape = {
  kind: z.string(),
  from: z.string(),
  to: z.string(),
  layer: z.string().optional(),
  type: z.string().optional(),
  tags: z.array(z.string()).optional(),
  x: z.record(z.any()).optional(),
};

export const writeTools: Tool[] = [
  {
    name: 'add_node',
    description: 'Append a node to archigraph.yaml. UUID is auto-assigned. Use update_node to modify existing nodes.',
    inputSchema: nodeShape,
    handler: async (ws, args) => {
      const ops: EditOperation[] = [{ op: 'add', path: 'nodes', value: stripUndefined(args) }];
      return summarize(ws.applyOps(ops));
    },
  },
  {
    name: 'update_node',
    description: 'Update fields on an existing node, identified by id. Object values are shallow-merged into the existing node.',
    inputSchema: {
      id: z.string().describe('Node id to update'),
      patch: z.record(z.any()).describe('Fields to set. Object values shallow-merge; primitive values replace.'),
    },
    handler: async (ws, args) => {
      const ops: EditOperation[] = [{ op: 'set', path: `nodes[id=${args.id}]`, value: args.patch }];
      return summarize(ws.applyOps(ops));
    },
  },
  {
    name: 'remove_node',
    description: 'Remove a node by id. Cascade-removes all edges where from or to equals the removed node id.',
    inputSchema: { id: z.string() },
    handler: async (ws, args) => {
      const ops: EditOperation[] = [{ op: 'remove', path: `nodes[id=${args.id}]` }];
      return summarize(ws.applyOps(ops));
    },
  },
  {
    name: 'add_edge',
    description: 'Append an edge to archigraph.yaml. UUID is auto-assigned.',
    inputSchema: edgeShape,
    handler: async (ws, args) => {
      const ops: EditOperation[] = [{ op: 'add', path: 'edges', value: stripUndefined(args) }];
      return summarize(ws.applyOps(ops));
    },
  },
  {
    name: 'update_edge',
    description: 'Update fields on an existing edge, identified by (from, to, kind).',
    inputSchema: {
      from: z.string(),
      to: z.string(),
      kind: z.string(),
      patch: z.record(z.any()),
    },
    handler: async (ws, args) => {
      const ops: EditOperation[] = [{
        op: 'set',
        path: `edges[from=${args.from},to=${args.to},kind=${args.kind}]`,
        value: args.patch,
      }];
      return summarize(ws.applyOps(ops));
    },
  },
  {
    name: 'remove_edge',
    description: 'Remove an edge identified by (from, to, kind).',
    inputSchema: {
      from: z.string(),
      to: z.string(),
      kind: z.string(),
    },
    handler: async (ws, args) => {
      const ops: EditOperation[] = [{
        op: 'remove',
        path: `edges[from=${args.from},to=${args.to},kind=${args.kind}]`,
      }];
      return summarize(ws.applyOps(ops));
    },
  },
];

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as Partial<T>;
}

function summarize(result: { applied: number; errors: string[] }) {
  const isError = result.errors.length > 0 && result.applied === 0;
  const lines = [
    `Applied ${result.applied} operation(s)`,
    ...result.errors.map((e) => `error: ${e}`),
  ];
  return {
    content: [{ type: 'text' as const, text: lines.join('\n') }],
    isError,
  };
}
