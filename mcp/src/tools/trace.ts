import { z } from 'zod';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, isAbsolute } from 'node:path';
import type { Tool } from '../types.js';

const DEFAULT_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.go', '.rs', '.java', '.kt', '.rb', '.php', '.cs', '.swift', '.scala', '.sql', '.yaml', '.yml', '.toml'];
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', '.cache', '__pycache__', 'target', 'venv', '.venv', '.idea', '.vscode']);

// Match `@archigraph <ref>` where ref is the node id, edge composite key, or uuid.
// Stops at whitespace, end of comment, or punctuation that wouldn't appear in an id.
const REF_PATTERN = /@archigraph\s+([A-Za-z0-9_.|\-]+)/g;

interface Ref {
  ref: string;
  file: string;
  line: number;
  context: string;
}

export const traceTools: Tool[] = [
  {
    name: 'scan_archigraph_refs',
    description: 'Walk a codebase looking for `@archigraph <ref>` comments and report which nodes/edges are referenced where. Returns a mapping of ref to file:line locations.',
    inputSchema: {
      path: z.string().describe('Absolute or workspace-relative path to scan'),
      extensions: z.array(z.string()).optional().describe(`File extensions to scan (with leading dot). Default: ${DEFAULT_EXTENSIONS.join(', ')}`),
    },
    handler: async (ws, args) => {
      const root = isAbsolute(args.path) ? args.path : join(ws.root, args.path);
      const extList: string[] = args.extensions ?? DEFAULT_EXTENSIONS;
      const exts = new Set<string>(extList.map((e) => e.startsWith('.') ? e : `.${e}`));
      const refs: Ref[] = [];

      await walk(root, exts, refs, root);

      const byRef: Record<string, Array<{ file: string; line: number; context: string }>> = {};
      for (const r of refs) {
        if (!byRef[r.ref]) byRef[r.ref] = [];
        byRef[r.ref].push({ file: r.file, line: r.line, context: r.context });
      }

      return {
        content: [{
          type: 'text' as const,
          text: JSON.stringify({
            root,
            totalRefs: refs.length,
            uniqueRefs: Object.keys(byRef).length,
            byRef,
          }, null, 2),
        }],
      };
    },
  },
];

async function walk(dir: string, exts: Set<string>, out: Ref[], root: string): Promise<void> {
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch {
    return;
  }
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry) || entry.startsWith('.')) continue;
    const full = join(dir, entry);
    let stats;
    try {
      stats = await stat(full);
    } catch {
      continue;
    }
    if (stats.isDirectory()) {
      await walk(full, exts, out, root);
    } else if (stats.isFile()) {
      const ext = entry.includes('.') ? entry.slice(entry.lastIndexOf('.')) : '';
      if (!exts.has(ext)) continue;
      await scanFile(full, out, root);
    }
  }
}

async function scanFile(path: string, out: Ref[], root: string): Promise<void> {
  let content: string;
  try {
    content = await readFile(path, 'utf-8');
  } catch {
    return;
  }
  if (!content.includes('@archigraph')) return;
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    REF_PATTERN.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = REF_PATTERN.exec(line)) !== null) {
      out.push({
        ref: match[1],
        file: relative(root, path),
        line: i + 1,
        context: line.trim(),
      });
    }
  }
}
