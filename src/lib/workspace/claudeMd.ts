/**
 * Generate the AGENTS.md content for a new archigraph workspace.
 * This acts as a "skill" that teaches AI coding agents about the archigraph format
 * and how to work within the workspace.
 */
export function generateWorkspaceAgentsMd(): string {
  return `# ArchiGraph Workspace

This workspace contains an architecture description in the ArchiGraph format. The architecture is defined across two files and implemented in subfolders.

## Workspace Structure

\`\`\`
.
├── CLAUDE.md              # This file — workspace conventions for AI agents
├── schema.yaml            # Vocabulary: layers, node kinds, edge kinds, fields, validation
├── archigraph.yaml        # Architecture: nodes, edges, views, rules
├── settings.yaml          # Editor settings (do not edit manually)
└── implementations/       # Generated implementation folders
    ├── <node-id>/         # One folder per implementable node
    │   ├── CLAUDE.md      # ArchiGraph skill reference (auto-loaded by Claude Code)
    │   ├── AGENTS.md      # AI-generated implementation requirements
    │   └── ...
    └── ...
\`\`\`

## ArchiGraph Format (v0.3)

The \`archigraph.yaml\` file describes a system architecture as a graph of nodes and edges.

### Nodes

Nodes are architectural elements — services, UIs, datastores, APIs, etc. Each node has:
- \`id\`: Unique identifier (dot-separated, e.g. \`svc.auth\`, \`ui.dashboard\`)
- \`kind\`: What type of element (defined in schema.yaml)
- \`layer\`: Which architectural layer it belongs to (defined in schema.yaml)
- \`name\`: Human-readable display name
- \`type\`: Optional subtype for the kind
- \`tags\`: Optional labels for filtering
- \`implementable\`: Optional boolean override — when true, this node gets an implementation folder
- \`x\`: Extension fields bag for custom data (defined per-kind in schema.yaml)

### Edges

Edges are relationships between nodes. Each edge has:
- \`kind\`: Relationship type (e.g. \`calls\`, \`reads\`, \`contains\`)
- \`from\`: Source node ID
- \`to\`: Target node ID
- \`layer\`: Which layer this relationship operates at
- \`x\`: Extension fields (protocol, auth mechanism, security classification, etc.)

### Views

Named subsets of nodes/edges for focused diagrams.

### Rules

Validation rules that check architectural constraints.

## Schema (\`schema.yaml\`)

The schema defines the vocabulary for this workspace:
- **Layers**: The abstraction stack (e.g. product → logical → runtime → data)
- **Node kinds**: Types of architectural elements with UI hints (shape, color)
- **Edge kinds**: Types of relationships
- **Fields**: Custom data fields (\`x.*\`) with types, labels, enums, and form hints
- **Connection rules**: Which node kinds can connect via which edge kinds (if defined)
- **Validation**: Required fields per kind
- **Forms**: CRUD UI layout for editing nodes/edges

## Implementable Nodes

Nodes marked as implementable (via their kind in the schema, or overridden per-node) each get a subfolder under \`implementations/\`. The Build system generates an \`AGENTS.md\` in each folder describing what to implement based on the node's neighbors and edges.

**Not every node gets a folder.** Parent nodes (e.g., a SPA, an API container) often \`contains\` child nodes (screens, internal services) that are NOT implementable. Those children must be implemented within the parent's codebase — the parent's \`AGENTS.md\` will list them under "Contained Nodes" with full detail including their external connections.

Only reference sibling \`../\` folders for nodes that actually have implementation folders. The generated \`AGENTS.md\` explicitly lists which sibling folders exist.

When working in an implementation folder:
1. **Read \`./AGENTS.md\`** for specific implementation requirements
2. **Read \`./CLAUDE.md\`** for the ArchiGraph skill (format conventions, traceability, feedback loop) — Claude Code loads this automatically
3. **Read \`../../archigraph.yaml\`** for the full system architecture — all nodes, edges, views, and rules
4. **Read \`../../schema.yaml\`** for the vocabulary — layers, kinds, fields, validation

## Conventions

- Node IDs use dot-separated namespaces: \`kind.name\` or \`kind.group.name\`
- Extension fields live under \`x.*\` (e.g. \`x.api.path\`, \`x.service.language\`)
- Edges should outnumber nodes — a well-connected architecture has rich relationships
- Every node should have at least one edge connecting it to the rest of the graph

## Architecture Feedback Loop — MANDATORY

**You MUST update \`archigraph.yaml\` continuously as you implement.** The archigraph is the living source of truth — every implementation decision that adds, changes, or refines architecture must be reflected in it immediately.

**Update the archigraph when you:**
- Add any new dependency (database, cache, queue, external API, library)
- Implement an endpoint or handler not yet in the archigraph
- Choose concrete details (ports, protocols, table schemas, env vars, config)
- Discover missing edges between components
- Split or reorganize code into new modules
- Find that an existing node or edge has incorrect details

**How:** Read \`schema.yaml\` for valid kinds/fields, then edit \`archigraph.yaml\` — add/modify nodes and edges. Do this **before or immediately after** writing the corresponding code. Never leave it for later.

**Never** write code that contradicts or extends beyond what the archigraph describes without updating the archigraph first.

## Code-to-ArchiGraph Traceability

When writing or modifying code, leave \`@archigraph\` comments that reference the node or edge being implemented. This creates a bidirectional map between the architecture and the codebase.

**Format:** \`// @archigraph <node-id>\` or \`// @archigraph <uuid>\`

**Placement:**
- **Files/modules**: Top of files implementing a component or service
- **Functions/handlers**: On functions implementing an interface node
- **Connections**: On code that establishes a connection corresponding to an edge (use \`kind|from|to|layer\` composite key)
- **Config**: On configuration blocks for a specific node (e.g., DB connection for a datastore)

**Example:**
\`\`\`typescript
// @archigraph svc.crm_api
export class CrmApiService {
  // @archigraph api.crm.list_customers
  async listCustomers() {
    // @archigraph reads|svc.crm_api|db.crm|data
    return this.db.query('SELECT * FROM customers');
  }
}
\`\`\`

Prefer UUID over ID when available. Keep comments directly above or on the relevant line.
`;
}
