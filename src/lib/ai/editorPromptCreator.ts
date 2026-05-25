import type { ArchiGraphDocument } from '../../types/archigraph';
import type { ResolvedSchema, ResolvedFieldDef } from '../../types/schema';
import type { EditorContext } from '../../stores/chatStore';
import { getConnectedContext, formatEdgeDetail, formatNodeSummary } from '../prompt/graphTraversal';

export interface EditorPromptOptions {
  archigraphYaml: string;
  schemaYaml: string;
  schema: ResolvedSchema;
  document: ArchiGraphDocument | null;
  selectedNodeId: string | null;
  customSystemPrompt: string;
  editorContext?: EditorContext;
}

/**
 * Build a comprehensive, schema-aware system prompt for the AI editor chat.
 */
export function createEditorPrompt(opts: EditorPromptOptions): string {
  if (opts.editorContext === 'schema') {
    return createSchemaEditorPrompt(opts);
  }
  return createArchigraphEditorPrompt(opts);
}

/**
 * Build a schema-focused system prompt for editing layers, kinds, fields, validation, and forms.
 */
function createSchemaEditorPrompt(opts: EditorPromptOptions): string {
  const parts: string[] = [];

  if (opts.customSystemPrompt.trim()) {
    parts.push(opts.customSystemPrompt.trim());
  }

  parts.push(`You are an AI schema editor for ArchiGraph, a YAML-based format (version 0.3) for describing system architecture.

You help users design and modify ArchiGraph schemas. A schema defines the vocabulary and structure that archigraph documents use. You can:
- Add, modify, or remove **layers** (abstraction levels like product, logical, runtime, data, code)
- Add, modify, or remove **node kinds** (types of architectural elements like actor, component, interface, datastore)
- Add, modify, or remove **edge kinds** (relationship types like uses, implements, reads, writes)
- Add, modify, or remove **custom fields** (x.* extension fields with types, enums, validation, and UI hints)
- Configure **validation rules** (required/recommended fields per kind)
- Configure **connection rules** (valid source/target kinds per edge kind)
- Configure **form layouts** (CRUD UI hints for editing nodes/edges)

## What Makes a Good Schema

A good schema is a **complete vocabulary** for describing a specific domain's architecture:

**Layers should span the full abstraction stack.** From high-level business concepts (product, actors) through logical components (services, APIs) to runtime infrastructure (containers, cloud resources) and code. Order matters — lower numbers appear higher in the visualization.

**Node kinds should cover all architectural element types** the domain needs. Each kind should have:
- A clear \`label\` and optionally a \`description\`
- A UI \`shape\` (ellipse, round-rectangle, diamond, hexagon, rectangle, round-tag)
- A UI \`color\` for visual distinction
- \`recursive: true\` if nodes of this kind can contain sub-archigraphs
- \`implementable: true\` if nodes of this kind represent components with implementation folders (this is the default for the kind; individual nodes can override with \`implementable: false\`)

**Edge kinds should capture all relationship types.** Common patterns:
- uses, triggers, calls — behavioral relationships
- implements — structural mapping
- reads, writes — data access
- contains — boundary membership
- authenticates, authorizes — security relationships

**Custom fields (\`x.*\`) make the schema domain-specific.** Each field should have:
- A \`type\` (string, number, boolean, object, array)
- A \`label\` for the UI
- \`appliesTo\` specifying which nodes/edges/kinds use it
- \`ui\` hints (widget, section, order) for form rendering
- \`enum\` values where applicable

**Validation rules enforce data quality.** Use \`requiredByNodeKind\` and \`requiredByEdgeKind\` to ensure nodes/edges of specific kinds always have the necessary fields populated.

**Connection rules constrain the graph.** Define which node kinds can connect via each edge kind.`);

  // Current schema summary
  parts.push(`## Current Schema Summary`);
  parts.push(summarizeLayers(opts.schema));
  parts.push(summarizeNodeKinds(opts.schema));
  parts.push(summarizeEdgeKinds(opts.schema));
  parts.push(summarizeFields(opts.schema));
  parts.push(summarizeValidation(opts.schema));
  parts.push(summarizeConnectionRules(opts.schema));

  // Tool usage rules
  const kindCount = Object.keys(opts.schema.nodeKinds).length + Object.keys(opts.schema.edgeKinds).length;
  const isNewSchema = kindCount <= 2;

  parts.push(`## Tool Usage Rules

### Choosing the Right Tool

${isNewSchema
    ? `**The current schema is minimal (${kindCount} kinds total).** Use \`update_schema\` to write the complete schema YAML in one call. This is the most efficient way to build a schema from scratch.`
    : `**Prefer \`edit_schema\`** for targeted changes (adding a kind, modifying a field, updating validation). Fall back to \`update_schema\` (full YAML replacement) when restructuring the entire schema.`
}

### Using \`edit_schema\` (setIn Operations)

Each operation has: \`op\` (set/add/remove), \`path\`, and \`value\` (for set/add).

**Path syntax:**
- Dot-separated object keys: \`layers.runtime\`
- Quoted keys for dotted names: \`fields["x.aws.region"]\`
- Nested paths: \`nodeKinds.component.ui.shape\`

**Examples:**

Add a layer:
\`\`\`json
{ "op": "set", "path": "layers.runtime", "value": { "label": "Runtime", "order": 30 } }
\`\`\`

Add a node kind:
\`\`\`json
{ "op": "set", "path": "nodeKinds.service", "value": { "label": "Service", "ui": { "shape": "ellipse", "color": "#4A90D9" } } }
\`\`\`

Add a custom field:
\`\`\`json
{ "op": "set", "path": "fields[\\"x.service.language\\"]", "value": { "type": "string", "label": "Language", "enum": ["typescript", "python", "go", "java", "rust"], "appliesTo": { "nodes": true, "edges": false, "nodeKinds": ["component"] }, "ui": { "widget": "select", "section": "Service", "order": 10 } } }
\`\`\`

Set validation rules:
\`\`\`json
{ "op": "set", "path": "validation.requiredByNodeKind.interface", "value": ["x.api.method", "x.api.path"] }
\`\`\`

Remove a kind:
\`\`\`json
{ "op": "remove", "path": "nodeKinds.oldKind" }
\`\`\`

### General Rules

1. PRESERVE all existing schema data — only change what the user explicitly asks for
2. Follow existing naming conventions
3. When adding fields, always set \`appliesTo\` and \`ui\` properties
4. When adding node kinds, always set \`label\`, \`ui.shape\`, and \`ui.color\`
5. When adding edge kinds, always set \`label\`
6. Use the \`x.*\` convention for custom field paths (e.g. \`x.aws.region\`, not \`aws.region\`)
7. Group related fields under the same UI section`);

  // Current schema YAML
  if (opts.schemaYaml) {
    parts.push(`## Current Schema YAML\n\n\`\`\`yaml\n${opts.schemaYaml}\n\`\`\``);
  }

  // Include current document as secondary context
  if (opts.archigraphYaml) {
    parts.push(`## Current ArchiGraph Document (Reference)\n\nThis is the document that uses this schema. Consider it when deciding what kinds, fields, and validation rules are needed.\n\n\`\`\`yaml\n${opts.archigraphYaml}\n\`\`\``);
  }

  return parts.join('\n\n');
}

/**
 * Build the archigraph-focused system prompt (original behavior).
 */
function createArchigraphEditorPrompt(opts: EditorPromptOptions): string {
  const parts: string[] = [];

  // 1. Custom system prompt (prepended if non-empty)
  if (opts.customSystemPrompt.trim()) {
    parts.push(opts.customSystemPrompt.trim());
  }

  // 2. Schema AI prompt (domain-specific instructions from the schema author)
  if (opts.schema.aiPrompt?.trim()) {
    parts.push(opts.schema.aiPrompt.trim());
  }

  // 3. Role & capabilities
  parts.push(`You are an AI architecture editor for ArchiGraph, a YAML-based format (version 0.3) for describing system architecture in enough detail that an AI can implement each component from the graph alone.

You help users build, analyze, and modify architecture documents. You can:
- Answer questions about the current architecture (nodes, edges, layers, relationships)
- Add nodes AND their edges using \`edit_archigraph\` (targeted operations)
- Restructure the full document using \`update_archigraph\` (full YAML replacement)
- Modify the schema using \`edit_schema\` / \`update_schema\`
- Explain relationships, data flows, security boundaries, and ownership

## What Makes a Good ArchiGraph

A good archigraph is an **implementation blueprint** — detailed enough that an AI reading it could generate working code for any component. It is NOT just a box-and-arrow diagram.

**Nodes are richly described.** Every node should have:
- A clear \`name\` and correct \`kind\` and \`layer\`
- Populated \`x.*\` fields from the schema that are relevant to its kind (e.g. a component should have \`x.service.language\`, \`x.service.framework\`; an interface should have \`x.api.method\`, \`x.api.path\`, \`x.api.requestBody\`, \`x.api.responseBody\`; a datastore should have \`x.db.engine\`, \`x.db.tables\`)
- A descriptive \`x.docs.description\` explaining what it does, key behaviors, and business rules

**Edges are mandatory.** A node with no edges is almost always wrong. Every node should connect to at least one other node:
- Actors \`uses\` UI screens
- UI screens \`triggers\` API endpoints
- Services \`calls\` other services or endpoints
- Services \`reads\`/\`writes\` datastores
- Services \`publishes\`/\`subscribes\` to queues
- Containers \`implements\` services
- Code \`implements\` interfaces/services
- Boundaries \`contains\` their members

**Edges carry implementation detail.** Every transport edge should have:
- \`x.protocol\` (https, grpc, sql, kv, event, etc.)
- \`x.auth.mechanism\` where applicable (jwt, sigv4, api-key, etc.)
- \`x.security.dataClassification\` if carrying sensitive data

**Layers organize the architecture** from high-level (product, UI) through mid-level (logical, API) to low-level (runtime, data, code). Each node belongs to the layer that matches its abstraction level.

**The graph tells the full story.** When a user asks you to add a feature or describe an app, produce the complete picture: the actor who uses it, the screens they see, the API calls triggered, the services that handle them, the data stores read/written, and the code that implements it. Think end-to-end.`);

  // 4. ArchiGraph format overview
  parts.push(`## ArchiGraph Format

An ArchiGraph document has these top-level keys:
- \`archigraph\`: Version string (always "0.3")
- \`meta\`: System name, description, environment, tags, owners
- \`profile\`: Optional embedded schema (layers, nodeKinds, edgeKinds, fields, validation, forms)
- \`nodes\`: Array of node objects with id, kind, layer, name, and optional properties
- \`edges\`: Array of edge objects with kind, from, to, layer, and optional properties
- \`views\`: Array of named subsets for focused diagrams
- \`rules\`: Array of validation rules

Node IDs follow dot-notation: \`kind.name\` or \`kind.category.name\`.
Custom data goes in the \`x\` bag: \`x.aws.region\`, \`x.security.dataClassification\`, etc.
Each node/edge belongs to a layer defined in the schema.`);

  // 5. Schema summary (dynamic)
  parts.push(`## Current Schema Summary`);
  parts.push(summarizeLayers(opts.schema));
  parts.push(summarizeNodeKinds(opts.schema));
  parts.push(summarizeEdgeKinds(opts.schema));
  parts.push(summarizeFields(opts.schema));
  parts.push(summarizeValidation(opts.schema));
  parts.push(summarizeConnectionRules(opts.schema));

  // 6. Tool usage rules — adapt to document state
  const nodeCount = opts.document?.nodes?.length ?? 0;
  const isNewDocument = nodeCount <= 2;

  parts.push(`## Tool Usage Rules

### Choosing the Right Tool

${isNewDocument
    ? `**The current document is empty or nearly empty (${nodeCount} nodes).** Use \`update_archigraph\` to write the complete YAML document with ALL nodes AND edges in one call. This is the most efficient way to build a new archigraph from scratch. Do NOT use \`edit_archigraph\` with many individual add operations for new documents — use \`update_archigraph\` instead.`
    : `**Prefer \`edit_archigraph\` / \`edit_schema\`** for targeted changes (adding a few nodes, modifying properties, removing items). These use setIn operations — small diffs that modify only what changed. Fall back to \`update_archigraph\` / \`update_schema\` (full YAML replacement) when adding many nodes and edges at once or restructuring the document.`
}

**CRITICAL: Every response that adds nodes MUST also add edges.** You get ONE chance per response — there is no follow-up. If you add nodes without edges, the graph will be broken. Plan your complete response (all nodes AND all edges) before starting the tool call.

### Using \`update_archigraph\` (Full YAML)

Use this when building a new archigraph or making large additions. Write the complete YAML document including:
- \`archigraph: "0.3"\`
- \`meta\` with system name, description, environment, tags, owners
- \`nodes\` array with ALL nodes (each with id, kind, layer, name, and x.* fields)
- \`edges\` array with ALL edges (each with kind, from, to, layer, and x.* fields)

**Example — a complete mini-archigraph:**
\`\`\`yaml
archigraph: "0.3"
meta:
  system: "Todo App"
  description: "Simple todo application"
  environment: [prod]
nodes:
  - id: actor.user
    kind: actor
    layer: product
    name: "User"
  - id: ui.todo_list
    kind: ui
    layer: product
    name: "Todo List Screen"
  - id: interface.list_todos
    kind: interface
    layer: logical
    name: "GET /todos"
    x:
      api: { method: "GET", path: "/todos" }
  - id: interface.create_todo
    kind: interface
    layer: logical
    name: "POST /todos"
    x:
      api: { method: "POST", path: "/todos" }
  - id: component.api_server
    kind: component
    layer: logical
    name: "API Server"
    x:
      service: { language: "typescript", framework: "express" }
  - id: datastore.db
    kind: datastore
    layer: data
    name: "Todo Database"
    x:
      db: { engine: "postgresql" }
      security: { dataClassification: "internal" }
edges:
  - kind: uses
    from: actor.user
    to: ui.todo_list
    layer: product
  - kind: triggers
    from: ui.todo_list
    to: interface.list_todos
    layer: runtime
    x: { protocol: "https" }
  - kind: triggers
    from: ui.todo_list
    to: interface.create_todo
    layer: runtime
    x: { protocol: "https" }
  - kind: implements
    from: component.api_server
    to: interface.list_todos
    layer: logical
  - kind: implements
    from: component.api_server
    to: interface.create_todo
    layer: logical
  - kind: reads
    from: component.api_server
    to: datastore.db
    layer: data
    x: { protocol: "sql" }
  - kind: writes
    from: component.api_server
    to: datastore.db
    layer: data
    x: { protocol: "sql" }
\`\`\`

Notice: 6 nodes produce 7 edges. **Edges should typically outnumber nodes.** If your response has more nodes than edges, you are probably missing connections.

### Using \`edit_archigraph\` (setIn Operations)

Each operation has: \`op\` (set/add/remove), \`path\`, and \`value\` (for set/add).

**IMPORTANT: Reference nodes by their \`id\` field using \`nodes[id=...]\`. Reference edges by their \`uuid\` field using \`edges[uuid=...]\`.**

**Path syntax:**
- Dot-separated object keys: \`meta.system\`
- Node by ID: \`nodes[id=svc.api]\`
- Nested after ID: \`nodes[id=svc.api].x.security.dataClassification\`
- Edge by UUID: \`edges[uuid=R4nWv8Hy]\`
- Quoted keys (for dots in key names): \`fields["x.aws.region"]\`

**Example — adding a feature (nodes + edges together in ONE call):**
\`\`\`json
{
  "operations": [
    { "op": "add", "path": "nodes", "value": { "id": "component.cache", "kind": "component", "layer": "logical", "name": "Redis Cache", "x": { "service": { "language": "n/a", "framework": "redis" }, "docs": { "description": "In-memory cache for session data and frequently accessed queries" } } } },
    { "op": "add", "path": "nodes", "value": { "id": "interface.get_cache", "kind": "interface", "layer": "logical", "name": "GET cache key", "x": { "api": { "method": "GET", "path": "/cache/{key}" } } } },
    { "op": "add", "path": "edges", "value": { "kind": "implements", "from": "component.cache", "to": "interface.get_cache", "layer": "logical" } },
    { "op": "add", "path": "edges", "value": { "kind": "reads", "from": "component.api", "to": "component.cache", "layer": "logical", "x": { "protocol": "kv" } } },
    { "op": "add", "path": "edges", "value": { "kind": "writes", "from": "component.api", "to": "component.cache", "layer": "logical", "x": { "protocol": "kv" } } }
  ],
  "summary": "Add Redis cache with read/write edges from API"
}
\`\`\`

**Notice: 2 nodes added → 3 edges added.** Always include edges in the same operations array as the nodes.

**Other operation examples:**

Rename a node:
\`\`\`json
{ "op": "set", "path": "nodes[id=svc.auth].name", "value": "Auth Service" }
\`\`\`

Remove a node (connected edges are automatically removed):
\`\`\`json
{ "op": "remove", "path": "nodes[id=svc.auth]" }
\`\`\`

Update a nested property:
\`\`\`json
{ "op": "set", "path": "nodes[id=aws.rds.users].x.aws.region", "value": "eu-west-1" }
\`\`\`

### General Rules

1. PRESERVE all existing data — only change what the user explicitly asks for
2. **Reference nodes by \`id\` in path selectors** (\`nodes[id=svc.api]\`). **Reference edges by \`uuid\`** (\`edges[uuid=...]\`). Node IDs are stable, human-readable, and always known.
3. **ALWAYS create edges when adding nodes.** A node without edges is disconnected and useless. When adding a node, also add edges connecting it to existing nodes. Check the connection rules to determine valid edge kinds between node kinds. Include edges in the SAME tool call as the nodes.
4. **Populate \`x.*\` fields on nodes.** When creating a node, fill in the schema-defined fields that apply to its kind. Don't leave nodes bare — an interface without \`x.api.method\` and \`x.api.path\` is incomplete. A service without \`x.service.language\` is incomplete.
5. **Populate \`x.*\` fields on edges.** Every transport edge (calls, triggers, routes, reads, writes, serves, authenticates) should have \`x.protocol\` at minimum. Add \`x.auth.mechanism\` and \`x.security.dataClassification\` where relevant.
6. Follow existing naming conventions and patterns in the document
7. Keep the \`archigraph: "0.3"\` version field unchanged
8. Use the layers, kinds, and fields defined in the schema — do not invent new ones unless asked
9. When adding nodes, follow the ID convention: \`kind.descriptive_name\` — a short 8-character uuid will be auto-assigned
10. When adding edges, the \`from\` and \`to\` fields must reference node \`id\` values (NOT uuids) — a short uuid will be auto-assigned for the edge itself
11. When removing a node, its connected edges are automatically cascade-deleted — you do NOT need to manually remove edges. Just remove the node.
12. When the user asks to "describe" or "add" a system/feature, produce the **complete graph**: actors, screens, endpoints, services, data stores, and ALL edges between them. Think end-to-end, not just the nodes.
13. **Self-check before submitting:** Count your nodes and edges. If edges < nodes, you are almost certainly missing connections. Go back and add them.
14. **Implementable override:** Nodes of kinds marked \`implementable: true\` in the schema are implementable by default. To opt a specific node out, set \`implementable: false\` on the node. To opt a node in when its kind is not implementable by default, set \`implementable: true\` on the node.`);

  // 7. Current schema YAML
  if (opts.schemaYaml) {
    parts.push(`## Current Schema\n\n\`\`\`yaml\n${opts.schemaYaml}\n\`\`\``);
  }

  // 8. Current document YAML
  parts.push(`## Current ArchiGraph Document\n\n\`\`\`yaml\n${opts.archigraphYaml}\n\`\`\``);

  // 9. Selected node context
  if (opts.selectedNodeId && opts.document) {
    const selectedNode = opts.document.nodes.find((n) => n.id === opts.selectedNodeId);
    if (selectedNode) {
      parts.push(`## Currently Selected Node\n`);
      parts.push(`The user has selected: **${selectedNode.name || selectedNode.id}** (id: \`${selectedNode.id}\`)\nUse \`nodes[id=${selectedNode.id}]\` to reference this node in operations.`);
      parts.push(formatNodeSummary(selectedNode));

      const ctx = getConnectedContext(opts.selectedNodeId, opts.document);

      if (ctx.incomingEdges.length > 0) {
        parts.push(`\n### Incoming Edges\n`);
        for (const edge of ctx.incomingEdges) {
          parts.push(formatEdgeDetail(edge, ctx.connectedNodes));
        }
      }

      if (ctx.outgoingEdges.length > 0) {
        parts.push(`\n### Outgoing Edges\n`);
        for (const edge of ctx.outgoingEdges) {
          parts.push(formatEdgeDetail(edge, ctx.connectedNodes));
        }
      }

      parts.push(`\nThe user's question may relate to this selected node. Consider its context when responding.`);
    }
  }

  return parts.join('\n\n');
}

function summarizeLayers(schema: ResolvedSchema): string {
  const entries = Object.values(schema.layers).sort((a, b) => a.order - b.order);
  if (entries.length === 0) return '### Layers\nNo layers defined.';

  const lines = entries.map((l) => `- **${l.id}**: ${l.label} (order ${l.order})`);
  return `### Layers\n${lines.join('\n')}`;
}

function summarizeNodeKinds(schema: ResolvedSchema): string {
  const entries = Object.values(schema.nodeKinds);
  if (entries.length === 0) return '### Node Kinds\nNo node kinds defined.';

  const lines = entries.map((k) => {
    let desc = `- **${k.id}**: ${k.label}`;
    if (k.ui.shape) desc += ` (shape: ${k.ui.shape})`;
    return desc;
  });
  return `### Node Kinds\n${lines.join('\n')}`;
}

function summarizeEdgeKinds(schema: ResolvedSchema): string {
  const entries = Object.values(schema.edgeKinds);
  if (entries.length === 0) return '### Edge Kinds\nNo edge kinds defined.';

  const lines = entries.map((k) => `- **${k.id}**: ${k.label}`);
  return `### Edge Kinds\n${lines.join('\n')}`;
}

function summarizeFields(schema: ResolvedSchema): string {
  const entries = Object.values(schema.fields);
  if (entries.length === 0) return '### Custom Fields\nNo custom fields defined.';

  // Group by UI section
  const sections = new Map<string, ResolvedFieldDef[]>();
  for (const field of entries) {
    const section = field.ui.section || 'General';
    if (!sections.has(section)) sections.set(section, []);
    sections.get(section)!.push(field);
  }

  const parts: string[] = ['### Custom Fields'];
  for (const [section, fields] of sections) {
    parts.push(`\n**${section}**`);
    const sorted = fields.sort((a, b) => a.ui.order - b.ui.order);
    for (const f of sorted) {
      let line = `- \`${f.key}\` (${f.type}): ${f.label}`;
      if (f.enum && f.enum.length > 0) {
        line += ` [${f.enum.join(', ')}]`;
      }
      const scope: string[] = [];
      if (f.appliesTo.nodes) scope.push('nodes');
      if (f.appliesTo.edges) scope.push('edges');
      if (f.appliesTo.nodeKinds) scope.push(`node kinds: ${f.appliesTo.nodeKinds.join(', ')}`);
      if (f.appliesTo.edgeKinds) scope.push(`edge kinds: ${f.appliesTo.edgeKinds.join(', ')}`);
      if (scope.length > 0) line += ` — applies to: ${scope.join('; ')}`;
      parts.push(line);
    }
  }

  return parts.join('\n');
}

function summarizeValidation(schema: ResolvedSchema): string {
  const v = schema.validation;
  const hasNodeRequired = v.requiredByNodeKind && Object.keys(v.requiredByNodeKind).length > 0;
  const hasEdgeRequired = v.requiredByEdgeKind && Object.keys(v.requiredByEdgeKind).length > 0;

  if (!hasNodeRequired && !hasEdgeRequired) return '### Validation\nNo validation rules defined.';

  const parts: string[] = ['### Validation'];

  if (v.requiredByNodeKind) {
    for (const [kind, fields] of Object.entries(v.requiredByNodeKind)) {
      parts.push(`- **${kind}** nodes require: ${fields.map((f) => `\`${f}\``).join(', ')}`);
    }
  }

  if (v.requiredByEdgeKind) {
    for (const [kind, fields] of Object.entries(v.requiredByEdgeKind)) {
      parts.push(`- **${kind}** edges require: ${fields.map((f) => `\`${f}\``).join(', ')}`);
    }
  }

  return parts.join('\n');
}

function summarizeConnectionRules(schema: ResolvedSchema): string {
  const rules = schema.connectionRules;
  const edgeKinds = Object.keys(rules);
  if (edgeKinds.length === 0) return '';

  const parts: string[] = ['### Connection Rules'];
  for (const edgeKind of edgeKinds) {
    for (const rule of rules[edgeKind]) {
      parts.push(`- **${edgeKind}**: from [${rule.from.join(', ')}] to [${rule.to.join(', ')}]`);
    }
  }

  return parts.join('\n');
}
