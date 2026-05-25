import { z } from 'zod';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Tool } from '../types.js';
import { isNodeImplementable } from '../../../src/lib/schema/implementable';
import { resolveSchema } from '../../../src/lib/schema/resolver';
import { getArchigraphSkillContent, ARCHIGRAPH_SKILL_FILENAME } from '../../../src/lib/workspace/archigraphSkill';
import { generateBuildSystemPrompt, generateBuildUserMessage } from '../../../src/lib/prompt/generateBuildPrompt';
import type { Node } from '../../../src/types/archigraph';

export const scaffoldTools: Tool[] = [
  {
    name: 'list_implementable_nodes',
    description: 'List nodes that are implementable (per schema kind default or per-node override). These are the nodes that should have a folder under implementations/.',
    inputSchema: {},
    handler: async (ws) => {
      const doc = ws.readDocument();
      const schemaRaw = ws.readSchema();
      if (!schemaRaw) return text('No schema.yaml — cannot determine implementability.', true);
      const schema = resolveSchema(schemaRaw);
      const out = (doc.nodes as Node[])
        .filter((n) => isNodeImplementable(n, schema))
        .map((n) => ({
          id: n.id,
          kind: n.kind,
          layer: n.layer,
          name: n.name,
          folderExists: existsSync(join(ws.implementationsDir, n.id)),
        }));
      return text(JSON.stringify(out, null, 2));
    },
  },
  {
    name: 'ensure_implementation_folder',
    description: 'Create implementations/<node-id>/ if missing and drop the static ArchiGraph skill file (CLAUDE.md) into it. Does NOT generate the per-node AGENTS.md — use get_build_prompt for that.',
    inputSchema: { id: z.string().describe('Node id') },
    handler: async (ws, args) => {
      if (args.id.includes('/') || args.id.includes('\\') || args.id.split('.').includes('..')) {
        return text(`Refusing unsafe node id "${args.id}" — must not contain path separators or "..".`, true);
      }
      const doc = ws.readDocument();
      const node = (doc.nodes as Node[]).find((n) => n.id === args.id);
      if (!node) return text(`No node with id "${args.id}"`, true);

      const folder = join(ws.implementationsDir, args.id);
      const created = !existsSync(folder);
      await mkdir(folder, { recursive: true });
      const skillPath = join(folder, ARCHIGRAPH_SKILL_FILENAME);
      await writeFile(skillPath, getArchigraphSkillContent(), 'utf-8');
      return text(JSON.stringify({ folder, created, skillFile: skillPath }, null, 2));
    },
  },
  {
    name: 'get_build_prompt',
    description: 'Return the system + user prompt for generating a per-node AGENTS.md (full neighbor context, contained children, edges, schema hints). Feed this to your AI to write implementations/<id>/AGENTS.md.',
    inputSchema: { id: z.string().describe('Node id to build the prompt for') },
    handler: async (ws, args) => {
      const doc = ws.readDocument();
      const schemaRaw = ws.readSchema();
      if (!schemaRaw) return text('No schema.yaml — build prompts need a schema.', true);
      const schema = resolveSchema(schemaRaw);
      const node = (doc.nodes as Node[]).find((n) => n.id === args.id);
      if (!node) return text(`No node with id "${args.id}"`, true);

      const system = generateBuildSystemPrompt();
      const user = generateBuildUserMessage(node, doc, schema);
      return text(JSON.stringify({ system, user }, null, 2));
    },
  },
];

function text(body: string, isError = false) {
  return { content: [{ type: 'text' as const, text: body }], isError };
}
