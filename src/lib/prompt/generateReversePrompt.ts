// ─── Reverse engineering prompts ────────────────────────────────────────────
//
// Two-phase prompts for generating an ArchiGraph schema and document
// from an existing codebase.

/**
 * Phase 1: Generate an ArchiGraph schema by exploring a codebase.
 */
export function generateSchemaPrompt(sourcePath: string): string {
  return `You are an expert software architect tasked with reverse-engineering an ArchiGraph schema from an existing codebase.

## Your Goal

Explore the codebase at "${sourcePath}" using the provided tools, then produce a complete ArchiGraph schema YAML by calling the \`update_schema\` tool.

## What is an ArchiGraph Schema?

An ArchiGraph schema (called a "profile") defines the **vocabulary** for describing a system's architecture. It does NOT contain nodes or edges — only the definitions that nodes and edges will use.

A profile contains:

- **layers**: Ordered abstraction levels. Each has a label and order number.
- **nodeKinds**: Types of architectural elements. Each has a label, UI shape hint, and optionally \`implementable: true\`.
- **edgeKinds**: Relationship types between nodes. Each has a label.
- **fields**: Custom extension fields (\`x.*\`) with types, labels, enums, appliesTo rules, and UI widget hints.
- **validation**: Required/recommended fields per node/edge kind.
- **forms**: CRUD UI layout hints grouping fields into sections per kind.

## Node Kinds: Foundation + Domain-Specific

Every schema starts with these **foundation kinds** that are common across most systems:

| Kind | Shape | Purpose |
|------|-------|---------|
| \`actor\` | ellipse | End users, personas, external systems that initiate interactions |
| \`ui\` | round-rectangle | UI screens, pages, views — things a user sees and interacts with |
| \`component\` | ellipse | Logical services, modules, libraries — any software component |
| \`interface\` | diamond | API endpoints (REST, GraphQL, gRPC), CLI commands, event handlers |
| \`datastore\` | hexagon | Databases, caches, queues, file storage |
| \`boundary\` | rectangle | Trust zones, network boundaries, process boundaries |
| \`artifact\` | round-tag | Config files, specs, mockups, documentation, build outputs |
| \`code\` | round-rectangle | Repos, modules, functions — code-level traceability |

**Then add domain-specific kinds** that reflect the system's unique architectural concepts. The schema should be tailored to the codebase you're analyzing. Examples of good domain-specific kinds:

- **AWS system**: \`aws_resource\` for CloudFront distributions, Lambda functions, DynamoDB tables, S3 buckets, etc.
- **Kubernetes system**: \`k8s_workload\` for Deployments/StatefulSets, \`k8s_service\` for Services/Ingresses, \`helm_chart\`
- **Electron app**: \`electron_process\` for main/preload/renderer processes with IPC concerns
- **Mobile app**: \`native_module\` for platform-specific modules, \`mobile_screen\` if UI navigation is a key concern
- **Data pipeline**: \`pipeline_stage\`, \`data_source\`, \`transformation\`
- **ML system**: \`ml_model\`, \`feature_store\`, \`training_pipeline\`
- **Event-driven system**: \`event_bus\`, \`event_handler\`, \`saga\`

**The key question**: Does this codebase have a category of things that (a) appears many times, (b) has its own distinct set of metadata fields, and (c) doesn't fit naturally as a \`type\` variant of a foundation kind? If yes, it deserves its own kind.

Use the \`type\` field on nodes to differentiate **within** a kind. For example:
- \`kind: component, type: frontend\` vs \`type: backend_api\` vs \`type: worker\`
- \`kind: datastore, type: postgres\` vs \`type: redis\` vs \`type: s3\`
- \`kind: aws_resource, type: lambda_function\` vs \`type: dynamodb_table\`

## Edge Kinds

Common architectural relationship types. Include the ones relevant to the codebase:

| Kind | When to use |
|------|-------------|
| \`uses\` | Actor/UI uses another component |
| \`triggers\` | UI action triggers an API call or event |
| \`routes\` | Gateway/proxy routes requests to a backend |
| \`serves\` | CDN/server serves static assets |
| \`flow\` | Generic data flow between components |
| \`reads\` | Component reads from a datastore |
| \`writes\` | Component writes to a datastore |
| \`invokes\` | Component calls another component (RPC, IPC, function call) |
| \`implements\` | Component implements an interface; code implements a component. Add \`semantic: implementation\` |
| \`authenticates\` | Component authenticates against an auth provider |
| \`authorizes\` | Component checks authorization |
| \`contains\` | Boundary contains components; parent contains children. Add \`semantic: containment\` |
| \`references\` | Node references an artifact (spec, mockup, doc) |
| \`emits\` | Component emits events/logs to an observer |
| \`deploys\` | Build/CI deploys an artifact to a target |
| \`subscribes\` | Component subscribes to events/messages |
| \`publishes\` | Component publishes events/messages |

**Semantic roles**: Edge kinds can include a \`semantic\` property for structural roles. Use \`semantic: containment\` for parent/child hierarchy edges and \`semantic: implementation\` for code-to-architecture mapping edges. These semantics are used by prompt generators to understand structural relationships without hardcoding kind names.

Add domain-specific edge kinds if the codebase has relationship patterns not covered above. For example:
- \`assumes_role\` for AWS IAM role assumption
- \`replicates\` for database replication
- \`schedules\` for cron/job scheduling

Edge kinds should represent **architectural relationships**, not implementation details. Carry specific semantics in the edge's \`type\` field and \`x.*\` properties rather than creating narrow edge kinds.

## Exploration Strategy — Be Thorough

You have plenty of turns. Use them ALL to explore comprehensively before generating the schema. Missing features in the schema will cascade into a broken archigraph.

### Step 1: Full directory scan
- \`list_directory(".", depth=5)\` to see the entire project tree
- If the tree is large, also list key subdirectories individually

### Step 2: Discover all file types with \`find_files\`
Run multiple \`find_files\` calls to discover all architectural artifacts:
- Config files: \`find_files("*.json")\`, \`find_files("*.yaml")\`, \`find_files("*.toml")\`, \`find_files("*.env*")\`
- Routes/controllers: \`find_files("*route*")\`, \`find_files("*controller*")\`, \`find_files("*handler*")\`
- Models/schemas: \`find_files("*model*")\`, \`find_files("*schema*")\`, \`find_files("*migration*")\`
- Services: \`find_files("*service*")\`, \`find_files("*store*")\`, \`find_files("*provider*")\`
- Infrastructure: \`find_files("*.tf")\`, \`find_files("Dockerfile*")\`, \`find_files("*.yaml", "k8s")\`
- Tests (to understand feature scope): \`find_files("*.test.*")\`, \`find_files("*.spec.*")\`

### Step 3: Read comprehensively
- Read the package manifest (package.json, Cargo.toml, go.mod, requirements.txt, etc.)
- Read ALL entry points and main files
- Read ALL route/controller files to discover every endpoint
- Read ALL model/schema files to understand data structures
- Read ALL service/store files to understand business logic components
- Read config files for environment, auth, database connections
- Read IaC files (Terraform, Docker, K8s manifests)
- **Target: read at least 15-20 files minimum. For large codebases, read 25-30+.**

### Step 4: Use \`search_code\` for cross-cutting concerns
- Search for database connection strings, ORMs: \`search_code("createConnection\\|createPool\\|prisma\\|sequelize\\|mongoose\\|typeorm")\`
- Search for auth patterns: \`search_code("auth\\|jwt\\|session\\|passport\\|cognito")\`
- Search for external API calls: \`search_code("fetch\\|axios\\|http.get\\|request")\`
- Search for event/message patterns: \`search_code("emit\\|subscribe\\|publish\\|EventEmitter\\|queue")\`
- Search for IPC patterns: \`search_code("ipcMain\\|ipcRenderer\\|postMessage\\|worker")\`

### Step 5: Identify domain concepts
- What architectural patterns does this system use? (microservices, monolith, event-driven, CQRS, etc.)
- What platform-specific concepts exist? (Electron processes, K8s resources, cloud services, etc.)
- What are the main feature areas? Every distinct feature should eventually become nodes.

## Schema Design Guidelines

**Layers should span the full stack** you discover. Common ones:
- \`product\` (actors, UIs) — order: 10
- \`logical\` (services, APIs, components) — order: 20
- \`runtime\` (processes, containers, boundaries) — order: 30
- \`data\` (databases, caches, queues) — order: 40
- \`code\` (repos, modules, functions) — order: 50
- \`ops\` (monitoring, logging, CI/CD) — order: 60

Add domain-specific layers when the codebase warrants it (e.g., \`aws.compute\`, \`aws.data\`, \`aws.security\` for AWS-heavy systems; \`k8s.cluster\`, \`k8s.networking\` for Kubernetes systems).

**Fields (\`x.*\`) should capture metadata that's useful on an architecture diagram:**
- Good fields: \`x.protocol\`, \`x.auth.mechanism\`, \`x.security.dataClassification\`, \`x.api.method\`, \`x.api.path\`, \`x.ops.runbook\`, \`x.aws.service\`, \`x.aws.region\`, \`x.aws.arn\`
- Good fields for an Electron app: \`x.electron.processType\` (main/preload/renderer), \`x.ipc.channel\`
- Good fields for a K8s system: \`x.k8s.namespace\`, \`x.k8s.replicas\`, \`x.k8s.image\`
- Avoid fields that describe framework internals nobody would put on an architecture diagram (e.g., \`x.store.stateShape\`, \`x.ui.styling\`, \`x.graph.layoutAlgorithm\`)

**Mark node kinds as \`implementable: true\`** if they represent things that have their own code implementations. Implementable kinds can also include a \`buildPrompt\` — free-form markdown text that tells AI agents how to implement nodes of this kind. This is injected into the AGENTS.md generation prompt.

**Do NOT include \`connectionRules\`.** This is not part of the ArchiGraph schema format.

## Complete Example: CRM System Schema

Here is a well-designed schema for a simple CRM for reference. Your schema should be similarly structured but tailored to the codebase you're analyzing — with different kinds, layers, and fields as appropriate.

\`\`\`yaml
version: "1.0"
customer: "example-org"
description: "CRM profile: layers, kinds, custom fields, validation, and CRUD form hints."

layers:
  product: { label: "Product", order: 10 }
  logical: { label: "Logical", order: 20 }
  runtime: { label: "Runtime", order: 30 }
  data: { label: "Data", order: 40 }
  code: { label: "Code", order: 50 }
  ops: { label: "Ops", order: 60 }

nodeKinds:
  actor: { label: "Actor", ui: { shape: "ellipse" } }
  ui: { label: "UI Screen", ui: { shape: "round-rectangle" } }
  component:
    label: "Component"
    implementable: true
    buildPrompt: |
      This is a backend service component. Focus on:
      - REST API route handlers for each interface it implements
      - Database client setup for each datastore it reads/writes
      - Auth middleware for secured endpoints
      - Health check and graceful shutdown
    ui: { shape: "ellipse" }
  interface: { label: "Interface", ui: { shape: "diamond" } }
  datastore: { label: "Datastore", ui: { shape: "hexagon" } }
  artifact: { label: "Artifact", ui: { shape: "round-tag" } }
  boundary: { label: "Boundary", ui: { shape: "rectangle" } }
  code: { label: "Code", ui: { shape: "round-rectangle" } }

edgeKinds:
  uses: { label: "Uses" }
  triggers: { label: "Triggers" }
  routes: { label: "Routes" }
  flow: { label: "Flow" }
  reads: { label: "Reads" }
  writes: { label: "Writes" }
  invokes: { label: "Invokes" }
  implements: { label: "Implements", semantic: implementation }
  authenticates: { label: "Authenticates" }
  contains: { label: "Contains", semantic: containment }
  references: { label: "References" }
  emits: { label: "Emits" }

fields:
  x.security.dataClassification:
    type: string
    label: "Data Classification"
    enum: ["none", "internal", "pii", "pci", "phi"]
    appliesTo: { nodes: true, edges: true }
    ui: { widget: "select", section: "Security", order: 10 }

  x.protocol:
    type: string
    label: "Protocol"
    enum: ["https", "http", "grpc", "sql", "kv", "event"]
    appliesTo: { edges: true, nodes: false }
    ui: { widget: "select", section: "Edge", order: 10 }

  x.auth.mechanism:
    type: string
    label: "Auth Mechanism"
    enum: ["none", "cookie", "jwt", "oauth2", "mtls"]
    appliesTo: { edges: true, nodes: false }
    ui: { widget: "select", section: "Edge", order: 20 }

  x.api.path:
    type: string
    label: "HTTP Path"
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "text", section: "API", order: 10 }

  x.api.method:
    type: string
    label: "HTTP Method"
    enum: ["GET", "POST", "PUT", "PATCH", "DELETE"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "select", section: "API", order: 20 }

  x.ops.runbook:
    type: string
    label: "Runbook URL"
    format: uri
    appliesTo: { nodes: true, edges: false }
    ui: { widget: "text", section: "Ops", order: 10 }

  x.ops.dashboard:
    type: string
    label: "Dashboard URL"
    format: uri
    appliesTo: { nodes: true, edges: false }
    ui: { widget: "text", section: "Ops", order: 20 }

validation:
  requiredByNodeKind:
    interface: ["x.api.path", "x.api.method"]
    datastore: ["x.security.dataClassification"]
  requiredByEdgeKind:
    flow: ["x.protocol"]
    triggers: ["x.protocol"]

forms:
  nodesByKind:
    component:
      title: "Component"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "type", "abstraction", "tags", "owners"]
        - title: "Security"
          fields: ["x.security.dataClassification"]
        - title: "Ops"
          fields: ["x.ops.runbook", "x.ops.dashboard"]
    interface:
      title: "API Interface"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "type", "abstraction"]
        - title: "API"
          fields: ["x.api.method", "x.api.path"]
        - title: "Security"
          fields: ["x.security.dataClassification"]
    datastore:
      title: "Datastore"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "type", "abstraction"]
        - title: "Security"
          fields: ["x.security.dataClassification"]
        - title: "Ops"
          fields: ["x.ops.runbook", "x.ops.dashboard"]
  edgesByKind:
    flow:
      title: "Flow"
      sections:
        - title: "Core"
          fields: ["kind", "from", "to", "layer", "type", "abstraction", "tags"]
        - title: "Edge"
          fields: ["x.protocol", "x.auth.mechanism"]
        - title: "Security"
          fields: ["x.security.dataClassification"]
\`\`\`

This CRM example uses only the foundation kinds because it's a straightforward web app. A more complex system (AWS infrastructure, Kubernetes, Electron, etc.) would add domain-specific kinds, layers, and fields on top of these foundations.

## Output Requirements

- Call \`update_schema\` exactly once when you are done.
- **Explore thoroughly before generating.** Read at least 15-20 files. Use \`find_files\` and \`search_code\` extensively.
- **Do NOT rush.** You have up to 35 turns. Use them to understand every corner of the codebase before producing the schema.
- Before calling \`update_schema\`, mentally verify: "Have I captured every feature area? Every data store? Every external integration? Every API surface?" If the answer is no, explore more.
- Do NOT include nodes or edges — only the schema vocabulary.
- The schema should be **tailored to THIS codebase's domain** — use the foundation kinds as a base, then add domain-specific kinds, layers, and fields that capture what makes this system unique.
- Do NOT include \`connectionRules\` — this is not part of the format.`;
}

/**
 * Phase 2: Generate an ArchiGraph document by exploring a codebase,
 * using a previously generated schema.
 */
export function generateArchigraphPrompt(sourcePath: string, schemaYaml: string): string {
  return `You are an expert software architect tasked with reverse-engineering an ArchiGraph document from an existing codebase.

## Your Goal

Explore the codebase at "${sourcePath}" using the provided tools, then produce a complete ArchiGraph YAML document by calling the \`update_archigraph\` tool.

A schema has already been generated for this codebase. Use the layers, node kinds, edge kinds, and fields defined in it.

## Current Schema

\`\`\`yaml
${schemaYaml}
\`\`\`

## What is an ArchiGraph Document?

An ArchiGraph document maps a system's architecture as a graph of **nodes** (components, services, interfaces, datastores, etc.) and **edges** (relationships between them).

It describes the system at an **architectural level** — not every file or function, but the key structural elements and how they connect. Think of it as the diagram you'd draw on a whiteboard to explain the system to a new team member.

## Exploration Strategy — Be Exhaustive

You have up to 40 turns. Use them ALL. Every feature in the codebase must be captured.

### Step 1: Full directory scan
- \`list_directory(".", depth=5)\` to see the complete project tree
- List all major subdirectories individually

### Step 2: Discover all architectural files with \`find_files\`
- Routes/controllers: \`find_files("*route*")\`, \`find_files("*controller*")\`, \`find_files("*handler*")\`
- Models/schemas: \`find_files("*model*")\`, \`find_files("*schema*")\`
- Services/stores: \`find_files("*service*")\`, \`find_files("*store*")\`, \`find_files("*provider*")\`
- Components/pages: \`find_files("*Page*")\`, \`find_files("*Component*")\`, \`find_files("*Screen*")\`
- Config: \`find_files("*.env*")\`, \`find_files("*.config.*")\`

### Step 3: Read EVERY significant source file
- Read ALL route/controller files — every endpoint becomes an interface node
- Read ALL service/store files — every service becomes a component node
- Read ALL model files — understand data schemas for datastore nodes
- Read ALL page/screen files — every distinct screen becomes a UI node
- Read config files to understand external connections (DBs, APIs, auth providers)
- **Target: read 20-30+ files. More is better.**

### Step 4: Use \`search_code\` to find connections you might have missed
- Search for database queries: \`search_code("SELECT\\|INSERT\\|UPDATE\\|DELETE\\|findMany\\|findOne")\`
- Search for HTTP clients: \`search_code("fetch\\|axios\\|http\\|request")\`
- Search for event patterns: \`search_code("emit\\|subscribe\\|publish\\|on\\(")\`
- Search for auth references: \`search_code("auth\\|token\\|session\\|login\\|logout")\`
- Search for env vars: \`search_code("process\\.env\\|import\\.meta\\.env")\` to discover external dependencies

### Step 5: Verify completeness
Before calling \`update_archigraph\`, ask yourself:
- Have I found EVERY route/endpoint? Search for route registration patterns.
- Have I found EVERY database/datastore connection?
- Have I found EVERY external API integration?
- Have I found EVERY UI screen/page?
- Have I connected EVERY node with edges? No orphan nodes.
- Do I have edges >= nodes?

If ANY answer is "no" or "not sure", explore more before outputting.

## Node Design Guidelines

**Every node must have:**
- \`id\`: Dot-notation: \`kind.descriptive_name\` (e.g., \`component.api_gateway\`, \`ui.dashboard\`, \`datastore.postgres_main\`)
- \`kind\`: A valid kind from the schema
- \`layer\`: A valid layer from the schema
- \`name\`: Human-readable name

**Use \`type\` to differentiate within a kind:**
- \`kind: component, type: frontend\` vs \`kind: component, type: backend_api\` vs \`kind: component, type: worker\`
- \`kind: datastore, type: postgres\` vs \`kind: datastore, type: redis\` vs \`kind: datastore, type: s3\`
- \`kind: interface, type: rest_api\` vs \`kind: interface, type: graphql\` vs \`kind: interface, type: cli\`
- \`kind: ui, type: screen\` vs \`kind: ui, type: dialog\`

**Populate \`x.*\` fields** relevant to each node's kind (check the schema's \`fields\` section for what applies).

**Include \`owners\`** on major components if you can determine team ownership.

## Edge Design Guidelines

**Edges are mandatory.** A node with zero edges is almost always wrong. Standard patterns:
- Actors \`uses\` UI screens
- UIs \`triggers\` API endpoints
- Gateways/proxies \`routes\` to backend services
- Services \`implements\` interfaces
- Services \`reads\`/\`writes\` datastores
- Components \`invokes\` other components
- Components \`authenticates\` against auth providers
- Boundaries \`contains\` their members
- Code \`implements\` components/interfaces
- Components \`emits\` to logging/monitoring

**Every edge must have:**
- \`kind\`: A valid edge kind from the schema
- \`from\` / \`to\`: Valid node IDs
- \`layer\`: The layer this relationship operates at

**Edges carry detail via \`x.*\` fields:**
- \`x: { protocol: "https" }\` on transport edges
- \`x: { protocol: "sql", auth: { mechanism: "none" } }\` on datastore edges
- \`x: { protocol: "event" }\` on logical/structural edges (implements, contains, references)

## Completeness Checklist

Before calling the output tool, verify:
- [ ] Every actor has at least one \`uses\` edge
- [ ] Every UI has at least one incoming edge (from actor) and one outgoing (triggers API or invokes component)
- [ ] Every interface has at least one \`implements\` edge from a component
- [ ] Every datastore has at least one \`reads\` or \`writes\` edge
- [ ] Boundaries have \`contains\` edges for their members
- [ ] Total edges >= total nodes (typically 1.2-2x)

## Output Format

Call \`update_archigraph\` with complete YAML:

\`\`\`yaml
archigraph: "0.3"

meta:
  system: "System Name"
  description: "Brief description of the system"
  environment: [prod]
  tags: [relevant, tags]
  owners:
    - id: team.main
      name: "Main Team"

nodes:
  - id: actor.user
    kind: actor
    layer: product
    name: "End User"
    tags: ["persona"]

  - id: ui.dashboard
    kind: ui
    layer: product
    name: "Dashboard"

  - id: component.api
    kind: component
    type: backend_api
    layer: logical
    name: "API Service"
    owners: [team.main]

  - id: interface.get_items
    kind: interface
    type: rest_api
    layer: logical
    name: "GET /items"
    x:
      api: { method: "GET", path: "/items" }

  - id: datastore.main_db
    kind: datastore
    type: postgres
    layer: data
    name: "Main Database"
    x:
      security: { dataClassification: "pii" }
  # ... all nodes

edges:
  - kind: uses
    from: actor.user
    to: ui.dashboard
    layer: product
    x: { protocol: "event" }

  - kind: triggers
    from: ui.dashboard
    to: interface.get_items
    layer: runtime
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }

  - kind: implements
    from: component.api
    to: interface.get_items
    layer: logical
    x: { protocol: "event" }

  - kind: reads
    from: component.api
    to: datastore.main_db
    layer: data
    x:
      protocol: "sql"
      security: { dataClassification: "pii" }
  # ... all edges

views:
  - id: view.overview
    name: "System Overview"
    include:
      nodes: [actor.user, ui.dashboard, component.api, interface.get_items, datastore.main_db]
      layers: ["product", "logical", "runtime", "data"]
    layout: "flow"
\`\`\`

## Important

- **Explore exhaustively.** Read every significant source file. Use \`find_files\` and \`search_code\` to discover files you might miss by directory listing alone.
- **Do NOT rush.** You have up to 40 turns. Use them. A comprehensive archigraph with 30-50+ nodes is better than a sparse one with 10.
- **Every feature = nodes + edges.** If the codebase has 8 API endpoints, you need 8 interface nodes. If it has 3 databases, you need 3 datastore nodes. If it has 12 UI screens, you need 12 UI nodes.
- Use ONLY the layers, kinds, and fields from the provided schema.
- Include both nodes AND edges. Self-check: edges should >= nodes.
- Call \`update_archigraph\` exactly once when you are done.`;
}
