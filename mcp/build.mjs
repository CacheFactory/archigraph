#!/usr/bin/env node
// Bundle the MCP server to a single ESM file at mcp/dist/index.js.
// Node-only — leaves npm deps as externals so they resolve at runtime.
import { build } from 'esbuild';
import { chmodSync, mkdirSync } from 'node:fs';

mkdirSync('mcp/dist', { recursive: true });

await build({
  entryPoints: ['mcp/src/index.ts'],
  outfile: 'mcp/dist/index.js',
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  sourcemap: true,
  banner: { js: '#!/usr/bin/env node' },
  logLevel: 'info',
});

chmodSync('mcp/dist/index.js', 0o755);
