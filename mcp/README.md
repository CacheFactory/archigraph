# archigraph-mcp

A [Model Context Protocol](https://modelcontextprotocol.io/) server that lets
Claude Code (or any MCP client) read, edit, validate, and scaffold ArchiGraph
workspaces directly.

## What it exposes

| Tool | Purpose |
|---|---|
| `get_graph` | Full ArchiGraph document |
| `list_nodes` / `list_edges` | Filtered queries (kind / layer / tags / from / to / id prefix) |
| `get_node` / `get_edge` | Single entity + incident edges |
| `get_schema` / `list_views` / `get_view` | Schema and view definitions |
| `add_node` / `update_node` / `remove_node` | Node CRUD (auto-uuid, cascade-delete edges) |
| `add_edge` / `update_edge` / `remove_edge` | Edge CRUD |
| `validate_graph` | Structural + schema field + rules-engine validation |
| `list_implementable_nodes` | Nodes that should have implementation folders |
| `ensure_implementation_folder` | Create folder + drop in the ArchiGraph skill `CLAUDE.md` |
| `get_build_prompt` | Return the system+user prompt for generating a per-node `AGENTS.md` |
| `scan_archigraph_refs` | Walk a codebase for `@archigraph <id>` comments |

## Install

The MCP ships in the same npm package as the viewer. From the viewer repo:

```sh
npm install
npm run build:mcp
```

This bundles to `mcp/dist/index.js`. The `archigraph-mcp` bin in `package.json`
points at it, so once you `npm link` (or install globally) you can run
`archigraph-mcp <workspace-path>` from anywhere.

## Register with Claude Code

Add the server to your Claude Code MCP config (typically
`~/.claude/mcp_servers.json` or via `claude mcp add`). For a local workspace at
`/Users/you/proj/my-architecture`:

```json
{
  "mcpServers": {
    "archigraph": {
      "command": "node",
      "args": [
        "/absolute/path/to/archigraph-viewer/mcp/dist/index.js",
        "/Users/you/proj/my-architecture"
      ]
    }
  }
}
```

Or, if you've installed the package globally:

```json
{
  "mcpServers": {
    "archigraph": {
      "command": "archigraph-mcp",
      "args": ["/Users/you/proj/my-architecture"]
    }
  }
}
```

The workspace path must contain `archigraph.yaml` (and ideally `schema.yaml`).
Each MCP server instance is locked to one workspace.

## Register with Claude Desktop

`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS:

```json
{
  "mcpServers": {
    "archigraph": {
      "command": "node",
      "args": [
        "/absolute/path/to/archigraph-viewer/mcp/dist/index.js",
        "/Users/you/proj/my-architecture"
      ]
    }
  }
}
```

Restart Claude Desktop to pick it up.

## Concurrency

All file IO is synchronous. JS is single-threaded, so any tool handler runs to
completion atomically before the next can start — parallel tool calls cannot
interleave a read with another handler's write.

## Building

```sh
npm run build:mcp     # bundle via esbuild -> mcp/dist/index.js
npm run typecheck:mcp # tsc --noEmit against mcp/src + reused lib/
```

The bundle inherits source code from `src/lib/{yaml,ai/operations,schema,validation,rules,workspace,prompt}`
so the MCP and the desktop app share a single source of truth for parsing,
mutation, validation, and prompt generation.
