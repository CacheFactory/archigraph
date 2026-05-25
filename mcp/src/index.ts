import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { Workspace } from './workspace.js';
import { readTools } from './tools/read.js';
import { writeTools } from './tools/write.js';
import { validateTools } from './tools/validate.js';
import { scaffoldTools } from './tools/scaffold.js';
import { traceTools } from './tools/trace.js';
import type { Tool } from './types.js';

function parseArgs(argv: string[]): { workspace: string } {
  const args = argv.slice(2);
  if (args.length === 0) {
    process.stderr.write('Usage: archigraph-mcp <workspace-path>\n');
    process.stderr.write('  workspace-path: directory containing archigraph.yaml and schema.yaml\n');
    process.exit(2);
  }
  return { workspace: args[0] };
}

async function main() {
  const { workspace: workspaceArg } = parseArgs(process.argv);

  let workspace: Workspace;
  try {
    workspace = new Workspace(workspaceArg);
  } catch (err) {
    process.stderr.write(`Failed to open workspace: ${(err as Error).message}\n`);
    process.exit(1);
  }

  const server = new McpServer({
    name: 'archigraph',
    version: '0.1.0',
  });

  const allTools: Tool[] = [
    ...readTools,
    ...writeTools,
    ...validateTools,
    ...scaffoldTools,
    ...traceTools,
  ];

  for (const tool of allTools) {
    server.tool(
      tool.name,
      tool.description,
      tool.inputSchema,
      async (input: unknown) => {
        try {
          return await tool.handler(workspace, input ?? {});
        } catch (err) {
          return {
            content: [{ type: 'text' as const, text: `Error in ${tool.name}: ${(err as Error).message}` }],
            isError: true,
          };
        }
      },
    );
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${(err as Error).stack ?? err}\n`);
  process.exit(1);
});
