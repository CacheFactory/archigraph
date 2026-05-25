/**
 * Static skill file content that gets copied into every implementation folder.
 * Teaches AI coding agents how to interact with the archigraph.
 */
export const ARCHIGRAPH_SKILL_FILENAME = 'CLAUDE.md';

export function getArchigraphSkillContent(): string {
  return `# ArchiGraph Implementation

**IMPORTANT: Before doing any work, read \`./AGENTS.md\` in this folder.** It contains the full implementation specification for this component — every API, datastore, connection, and requirement. Do not start coding until you have read it.

This implementation folder is part of an ArchiGraph workspace. The architecture is defined in YAML and this code implements a specific component within it.

## Key Files

| Path | Purpose |
|------|---------|
| \`./AGENTS.md\` | **Read this first** — implementation requirements for this component |
| \`../../archigraph.yaml\` | Full system architecture — nodes, edges, views, rules |
| \`../../schema.yaml\` | Vocabulary — layers, node/edge kinds, custom fields, validation |
| \`../../CLAUDE.md\` | Workspace-level conventions |

## ArchiGraph Format (v0.3)

ArchiGraph describes system architecture as a directed graph:

- **Nodes**: Architectural elements (services, UIs, datastores, APIs, boundaries, code refs). Each has an \`id\`, \`kind\`, \`layer\`, \`name\`, and optional extension fields under \`x.*\`.
- **Edges**: Relationships between nodes (\`uses\`, \`reads\`, \`writes\`, \`implements\`, \`contains\`, etc.). Each has \`kind\`, \`from\`, \`to\`, \`layer\`, and optional \`x.*\` fields.
- **Views**: Named subsets of nodes/edges for focused diagrams.
- **Rules**: Validation constraints on the architecture.

The **schema** defines the allowed vocabulary — which layers, node kinds, edge kinds, and custom fields exist. Every workspace has its own schema tailored to the organisation.

## Architecture Feedback Loop — MANDATORY

**The archigraph is the living source of truth. You MUST update \`../../archigraph.yaml\` continuously as you implement.** This is not optional — every implementation decision that refines the architecture must be reflected in the archigraph.

### When to update the archigraph

Update \`../../archigraph.yaml\` **before or immediately after** writing the corresponding code:

- **New dependencies**: Adding a database client, cache, queue, or external API call? Add the node and its edges to the archigraph first.
- **New endpoints**: Implementing a route handler that isn't in the archigraph? Add the \`interface\` node and its \`implements\`/\`triggers\` edges.
- **Refined details**: Chose a specific database table structure, added error handling paths, picked concrete ports or protocols? Update the relevant \`x.*\` fields on the node or edge.
- **Missing edges**: Discovered service A calls service B but there's no edge? Add the edge with the correct \`kind\`, \`from\`, \`to\`, \`layer\`, and \`x.*\` fields.
- **Implementation splits**: Broke a component into sub-modules? Add child nodes and \`contains\` edges.
- **Config and env vars**: Using environment variables, config files, or secrets? Add or update \`x.*\` fields documenting them.
- **Corrections**: Found that the architecture says HTTPS but you're using gRPC? Fix the edge's \`x.protocol\` field.

### How to update

1. Read \`../../schema.yaml\` to know the valid node kinds, edge kinds, layers, and \`x.*\` fields
2. Edit \`../../archigraph.yaml\` — add/modify nodes in the \`nodes:\` array and edges in the \`edges:\` array
3. Follow existing naming conventions in the file (look at how existing node IDs and edges are structured)
4. Continue implementing

### What NOT to do

- **Never skip the update** because "it's a small detail" — small details compound into architecture drift
- **Never add code that contradicts the archigraph** — fix the archigraph first, then write the code
- **Never leave TODOs** like "update archigraph later" — do it now while the context is fresh

## Code-to-ArchiGraph Traceability

Leave \`@archigraph\` comments in code that reference the node or edge being implemented. This creates a bidirectional map between architecture and code.

### Format

\`\`\`
// @archigraph <node-id>        — for nodes
// @archigraph <uuid>           — prefer UUID when available
// @archigraph kind|from|to|layer  — for edges (composite key)
\`\`\`

### Where to place them

- **Top of files**: \`// @archigraph svc.auth\` on files implementing a component
- **Functions/handlers**: \`// @archigraph api.auth.login\` on functions implementing an interface
- **Connections**: \`// @archigraph reads|svc.crm_api|db.crm|data\` on code establishing a connection
- **Config**: \`// @archigraph cache.sessions\` on configuration for a specific node

### Example

\`\`\`typescript
// @archigraph svc.crm_api
export class CrmApiService {
  // @archigraph api.crm.list_customers
  async listCustomers() {
    // @archigraph reads|svc.crm_api|db.crm|data
    return this.db.query('SELECT * FROM customers');
  }

  // @archigraph api.crm.update_customer
  async updateCustomer(id: string, patch: Partial<Customer>) {
    // @archigraph writes|svc.crm_api|db.crm|data
    return this.db.update('customers', id, patch);
  }
}
\`\`\`

## Sibling Folders

Other implementable nodes in the same workspace have their own folders at \`../<node-id>/\`. Check \`./AGENTS.md\` for which specific siblings are relevant to this component and how they connect.

## Working With the Architecture

To understand this component's role in the system:

1. Read \`./AGENTS.md\` for specific implementation requirements
2. Read \`../../archigraph.yaml\` to see how this component connects to the rest of the system
3. Search for edges where this component's ID appears in \`from\` or \`to\` fields
4. Read \`../../schema.yaml\` to understand available kinds, layers, and custom fields
`;
}
