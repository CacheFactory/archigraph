import { z } from 'zod';
import type { Workspace } from '../workspace.js';
import type { Tool } from '../types.js';
import type { Node, Edge } from '../../../src/types/archigraph';

function matchTags(itemTags: string[] | undefined, wanted: string[] | undefined): boolean {
  if (!wanted || wanted.length === 0) return true;
  if (!itemTags || itemTags.length === 0) return false;
  return wanted.every((t) => itemTags.includes(t));
}

export const readTools: Tool[] = [
  {
    name: 'get_graph',
    description: 'Return the full ArchiGraph document (nodes, edges, views, rules, meta). Use this when you need the complete graph; prefer list_* / get_* for targeted queries.',
    inputSchema: {},
    handler: async (ws: Workspace) => {
      const doc = ws.readDocument();
      return text(JSON.stringify(doc, null, 2));
    },
  },
  {
    name: 'list_nodes',
    description: 'List nodes, optionally filtered by kind, layer, or tags (all-match).',
    inputSchema: {
      kind: z.string().optional().describe('Filter by node kind (exact match)'),
      layer: z.string().optional().describe('Filter by layer (exact match)'),
      tags: z.array(z.string()).optional().describe('Require all of these tags'),
      idPrefix: z.string().optional().describe('Filter by id prefix (e.g. "svc.")'),
    },
    handler: async (ws, args) => {
      const doc = ws.readDocument();
      const filtered = doc.nodes.filter((n: Node) => {
        if (args.kind && n.kind !== args.kind) return false;
        if (args.layer && n.layer !== args.layer) return false;
        if (args.idPrefix && !n.id.startsWith(args.idPrefix)) return false;
        if (!matchTags(n.tags, args.tags)) return false;
        return true;
      });
      return text(JSON.stringify(filtered.map(slimNode), null, 2));
    },
  },
  {
    name: 'list_edges',
    description: 'List edges, optionally filtered by kind, layer, from-node, or to-node.',
    inputSchema: {
      kind: z.string().optional(),
      layer: z.string().optional(),
      from: z.string().optional().describe('Filter by source node id'),
      to: z.string().optional().describe('Filter by target node id'),
    },
    handler: async (ws, args) => {
      const doc = ws.readDocument();
      const filtered = doc.edges.filter((e: Edge) => {
        if (args.kind && e.kind !== args.kind) return false;
        if (args.layer && e.layer !== args.layer) return false;
        if (args.from && e.from !== args.from) return false;
        if (args.to && e.to !== args.to) return false;
        return true;
      });
      return text(JSON.stringify(filtered, null, 2));
    },
  },
  {
    name: 'get_node',
    description: 'Return a single node by id, including all fields and the edges incident to it.',
    inputSchema: { id: z.string().describe('Node id, e.g. "svc.auth"') },
    handler: async (ws, args) => {
      const doc = ws.readDocument();
      const node = doc.nodes.find((n: Node) => n.id === args.id);
      if (!node) return text(`No node with id "${args.id}"`, true);
      const incoming = doc.edges.filter((e: Edge) => e.to === args.id);
      const outgoing = doc.edges.filter((e: Edge) => e.from === args.id);
      return text(JSON.stringify({ node, incoming, outgoing }, null, 2));
    },
  },
  {
    name: 'get_edge',
    description: 'Return a single edge identified by (from, to, kind). If multiple match, returns all.',
    inputSchema: {
      from: z.string(),
      to: z.string(),
      kind: z.string().optional(),
    },
    handler: async (ws, args) => {
      const doc = ws.readDocument();
      const matches = doc.edges.filter((e: Edge) =>
        e.from === args.from && e.to === args.to && (!args.kind || e.kind === args.kind),
      );
      if (matches.length === 0) return text(`No edge from "${args.from}" to "${args.to}"${args.kind ? ` of kind "${args.kind}"` : ''}`, true);
      return text(JSON.stringify(matches, null, 2));
    },
  },
  {
    name: 'get_schema',
    description: 'Return the workspace schema.yaml (layers, node/edge kinds, fields, validation hints, forms).',
    inputSchema: {},
    handler: async (ws) => {
      const schema = ws.readSchema();
      if (!schema) return text('No schema.yaml in workspace.', true);
      return text(JSON.stringify(schema, null, 2));
    },
  },
  {
    name: 'list_views',
    description: 'List defined views (named subsets of nodes/edges for focused diagrams).',
    inputSchema: {},
    handler: async (ws) => {
      const doc = ws.readDocument();
      return text(JSON.stringify((doc.views ?? []).map((v) => ({ id: v.id, name: v.name, description: v.description })), null, 2));
    },
  },
  {
    name: 'get_view',
    description: 'Return a single view definition (include/exclude rules, layout) by id.',
    inputSchema: { id: z.string() },
    handler: async (ws, args) => {
      const doc = ws.readDocument();
      const view = (doc.views ?? []).find((v) => v.id === args.id);
      if (!view) return text(`No view with id "${args.id}"`, true);
      return text(JSON.stringify(view, null, 2));
    },
  },
];

function slimNode(n: Node) {
  return { id: n.id, kind: n.kind, layer: n.layer, name: n.name, tags: n.tags };
}

function text(body: string, isError = false) {
  return { content: [{ type: 'text' as const, text: body }], isError };
}
