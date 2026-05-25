/**
 * FormForge SaaS Schema
 *
 * Custom schema for describing the architecture of FormForge,
 * a multi-tenant online form builder SaaS platform.
 * Focused on implementation-relevant data for prompt generation.
 */
export const DEFAULT_SCHEMA_YAML = `\
schemaVersion: "1.0"

meta:
  name: "FormForge SaaS Schema"
  description: "Schema for describing the architecture of FormForge, a multi-tenant online form builder SaaS."
  version: "2026.02"
  customer: "formforge"

layers:
  product:
    label: "Product"
    order: 10
    ui: { color: "#4CAF50" }
  ui:
    label: "UI"
    order: 15
    ui: { color: "#2196F3" }
  logical:
    label: "Logical"
    order: 20
    ui: { color: "#9C27B0" }
  api:
    label: "API"
    order: 25
    ui: { color: "#FF9800" }
  runtime:
    label: "Runtime"
    order: 30
    ui: { color: "#673AB7" }
  aws:
    label: "AWS"
    order: 40
    ui: { color: "#FF5722" }
  data:
    label: "Data"
    order: 50
    ui: { color: "#795548" }
  code:
    label: "Code"
    order: 60
    ui: { color: "#00BCD4" }
  ops:
    label: "Ops"
    order: 70
    ui: { color: "#FF9800" }

nodeKinds:
  actor:
    label: "Actor"
    description: "External user or system that interacts with the platform"
    ui: { shape: "ellipse", color: "#4CAF50" }
  ui:
    label: "UI Screen"
    description: "React frontend screen or page"
    recursive: true
    implementable: true
    buildPrompt: |
      This is a React frontend screen or page. Focus on:
      - React component with proper routing setup (React Router)
      - Page layout, responsive design, and accessibility
      - State management via Zustand stores or React hooks
      - API integration for each "triggers" edge (fetch/axios calls to backend endpoints)
      - Loading, error, and empty states for all async operations
      - Form handling and validation for any user input interactions
      - Navigation between screens matching "navigates" edges
      For parent UIs (recursive): scaffold the app shell with shared layout, nav, and nested routes for child screens.
    ui: { shape: "round-rectangle", color: "#2196F3" }
  interaction:
    label: "Interaction"
    description: "User action within a UI screen (click, submit, drag)"
    ui: { shape: "barrel", color: "#26C6DA" }
  component:
    label: "Service"
    description: "Backend microservice or logical component"
    implementable: true
    buildPrompt: |
      This is a backend microservice or logical component. Focus on:
      - Express/Fastify HTTP server with route handlers for each interface it implements
      - Database client setup for each datastore it reads/writes (Prisma, Knex, or raw driver)
      - Auth middleware for endpoints that have "authenticates" edges
      - Message queue consumers/producers for any "publishes"/"subscribes" edges
      - Service-to-service HTTP clients for "calls" edges to other components
      - Health check endpoint and graceful shutdown handlers
      - Structured logging and error handling middleware
      - Environment-based configuration for all connection strings and secrets
    ui: { shape: "ellipse", color: "#9C27B0", supportsPromptGeneration: true }
  interface:
    label: "API Endpoint"
    description: "REST API endpoint or contract"
    ui: { shape: "diamond", color: "#FF9800" }
  datastore:
    label: "Datastore"
    description: "Database, cache, or persistent storage"
    ui: { shape: "hexagon", color: "#795548" }
  queue:
    label: "Message Queue"
    description: "SQS queue for async processing"
    ui: { shape: "barrel", color: "#E91E63" }
  container:
    label: "Container"
    description: "Docker/ECS container running a service"
    implementable: true
    buildPrompt: |
      This is a Docker/ECS containerized service. Focus on:
      - Dockerfile with multi-stage build (builder + runtime)
      - Application entrypoint and process management
      - Environment variable configuration for all connection strings and secrets
      - Health check endpoint for container orchestrator probes
      - Graceful shutdown handling (SIGTERM)
      - Logging to stdout/stderr for container log drivers
      For parent containers (recursive): scaffold the deployable app with shared networking and internal service discovery for children.
    ui: { shape: "round-rectangle", color: "#F44336" }
  cdn:
    label: "CDN"
    description: "CloudFront distribution for static assets and embed SDK"
    ui: { shape: "round-tag", color: "#03A9F4" }
  boundary:
    label: "Boundary"
    description: "Trust zone or network boundary"
    ui: { shape: "rectangle", color: "#607D8B" }
  artifact:
    label: "Artifact"
    description: "Document, spec, SDK, or design asset"
    ui: { shape: "round-tag", color: "#E91E63" }
  code:
    label: "Code"
    description: "Repository, module, or code artifact"
    ui: { shape: "round-rectangle", color: "#00BCD4" }

edgeKinds:
  uses:
    label: "Uses"
    description: "Actor uses a screen or service"
    ui: { color: "#4CAF50" }
  navigates:
    label: "Navigates"
    description: "UI navigation between screens"
    ui: { color: "#03A9F4" }
  triggers:
    label: "Triggers"
    description: "Action that initiates an API call or event"
    ui: { color: "#FF9800" }
  calls:
    label: "Calls"
    description: "Direct HTTP/RPC call between services"
    ui: { color: "#2196F3" }
  routes:
    label: "Routes"
    description: "Proxies or forwards requests"
    ui: { color: "#2196F3" }
  serves:
    label: "Serves"
    description: "Provides or renders content"
    ui: { color: "#9C27B0" }
  reads:
    label: "Reads"
    description: "Reads data from a store"
    ui: { color: "#8BC34A" }
  writes:
    label: "Writes"
    description: "Writes data to a store"
    ui: { color: "#F44336" }
  publishes:
    label: "Publishes"
    description: "Publishes message to a queue"
    ui: { color: "#E91E63" }
  subscribes:
    label: "Subscribes"
    description: "Subscribes to messages from a queue"
    ui: { color: "#AB47BC" }
  authenticates:
    label: "Authenticates"
    description: "Validates identity"
    ui: { color: "#009688" }
  authorizes:
    label: "Authorizes"
    description: "Checks permissions"
    ui: { color: "#FF5722" }
  implements:
    label: "Implements"
    description: "Realizes or implements an interface or service"
    semantic: implementation
    ui: { color: "#3F51B5" }
  contains:
    label: "Contains"
    description: "Parent contains child"
    semantic: containment
    ui: { color: "#9E9E9E" }
  references:
    label: "References"
    description: "Links to documentation or artifact"
    ui: { color: "#00BCD4" }
  deploys:
    label: "Deploys"
    description: "Deploys or provisions"
    ui: { color: "#FFC107" }
  caches:
    label: "Caches"
    description: "Caches data in a store"
    ui: { color: "#CDDC39" }
  emits:
    label: "Emits"
    description: "Publishes events or logs"
    ui: { color: "#E91E63" }

connectionRules:
  uses:
    - from: [actor]
      to: [ui, component, interface]

  navigates:
    - from: [interaction]
      to: [ui]
    - from: [ui]
      to: [ui]

  contains:
    - from: [ui]
      to: [interaction, ui]
    - from: [boundary]
      to: [component, datastore, container, queue, cdn, ui, interface]
    - from: [code]
      to: [code]

  triggers:
    - from: [interaction]
      to: [interface]
    - from: [ui]
      to: [interface]
    - from: [component]
      to: [interface, component]

  calls:
    - from: [interaction]
      to: [interface]
    - from: [component]
      to: [interface, component]
    - from: [container]
      to: [interface, component, container]

  routes:
    - from: [component, container, cdn]
      to: [component, container, interface]

  serves:
    - from: [component, container, cdn]
      to: [ui, component, artifact]

  reads:
    - from: [component]
      to: [datastore]
    - from: [container]
      to: [datastore]

  writes:
    - from: [component]
      to: [datastore]
    - from: [container]
      to: [datastore]

  publishes:
    - from: [component]
      to: [queue]

  subscribes:
    - from: [component]
      to: [queue]

  authenticates:
    - from: [ui, component, interaction]
      to: [interface, component]

  authorizes:
    - from: [component]
      to: [interface, component]

  implements:
    - from: [component]
      to: [interface]
    - from: [container]
      to: [component]
    - from: [code]
      to: [interface, component, container]
    - from: [datastore]
      to: [datastore]

  references:
    - from: [ui, interface, component, artifact, code]
      to: [artifact, code]

  deploys:
    - from: [code, artifact]
      to: [component, container, datastore, queue, cdn]

  caches:
    - from: [component]
      to: [datastore]

  emits:
    - from: [component, container]
      to: [component, datastore, queue]

fields:
  # ══════════════════════════════════
  # SERVICE FIELDS (component nodes)
  # ══════════════════════════════════
  x.service.language:
    type: string
    label: "Language"
    description: "Primary programming language. Determines import style, type system, error handling patterns, and package manager used in generated code."
    enum: ["TypeScript", "JavaScript", "Go", "Python", "Rust", "Java"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "select", section: "Service", order: 10 }

  x.service.framework:
    type: string
    label: "Framework"
    description: "Web framework or runtime (e.g. Express.js, Fastify, Hono, NestJS, Flask, Gin). Include version if it affects API style. Determines middleware patterns, request/response handling, route registration, and dependency injection approach."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "text", section: "Service", order: 20 }

  x.service.port:
    type: number
    label: "Port"
    description: "Default listening port for the HTTP server. Used in Docker EXPOSE, health check URLs, service discovery, and load balancer target group configuration."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "number", section: "Service", order: 30 }

  x.service.healthCheck:
    type: string
    label: "Health Check Path"
    description: "HTTP GET endpoint that returns 200 when the service is healthy (e.g. /health, /healthz). Should verify critical dependencies (DB connectivity, cache reachability). Used by load balancers and container orchestrators to determine readiness."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "text", section: "Service", order: 40 }

  x.service.entrypoint:
    type: string
    label: "Entrypoint"
    description: "Main file or command to start the service (e.g. src/server.ts, cmd/api/main.go). Include the startup sequence: config loading, DB connection pool init, middleware registration, route mounting, graceful shutdown handler."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "text", section: "Service", order: 50 }

  x.service.envVars:
    type: string
    label: "Environment Variables"
    description: "Required environment variables with descriptions and example values. Format: VAR_NAME - description (example). Include DB connection strings, API keys, feature flags, log levels, and any secrets. Mark which are required vs optional with defaults."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "code", section: "Service", order: 60 }

  x.service.middleware:
    type: string
    label: "Middleware Stack"
    description: "Ordered list of middleware applied to all or specific routes. Include: CORS config, request logging, body parsing (with size limits), auth token validation, tenant resolution, rate limiting, request ID generation, error handling. Specify order because it matters."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "textarea", section: "Service", order: 70 }

  x.service.errorHandling:
    type: string
    label: "Error Handling Strategy"
    description: >-
      How this service handles and reports errors. Include: error response format
      (e.g. error with string, code, and optional details object), HTTP status code mapping,
      error logging approach, whether stack traces are exposed in non-prod, and global error
      handler behavior for unhandled exceptions.
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "textarea", section: "Service", order: 80 }

  x.service.logging:
    type: string
    label: "Logging & Observability"
    description: "Logging library (e.g. pino, winston), log format (JSON structured), log levels used, correlation/request ID propagation, and what gets logged per request (method, path, status, duration, tenant). Include any metrics emitted (request count, latency histograms, error rates)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "textarea", section: "Service", order: 90 }

  x.service.dependencies:
    type: string
    label: "Key Dependencies"
    description: "Critical packages this service depends on with version constraints. Format: package@version - purpose. Example: express@4.18 - HTTP framework, prisma@5.10 - ORM, zod@3.22 - request validation, pino@8.0 - structured logging, ioredis@5.3 - Redis client. These determine import statements, initialization patterns, and available APIs in generated code. Include dev dependencies for testing: vitest, supertest, etc."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "code", section: "Service", order: 95 }

  x.service.auth:
    type: string
    label: "Auth Implementation"
    description: "How this service authenticates and authorizes incoming requests. Cover: (1) Where tokens are extracted from (Authorization: Bearer header, cookie name, X-API-Key header). (2) Token validation steps (verify JWT signature with public key, check expiry, extract claims like userId and tenantId). (3) How user context is attached to the request object. (4) Role/permission checking (RBAC middleware, per-route guards). (5) What happens on failure: 401 for missing/expired tokens, 403 for insufficient permissions, exact error response body."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "textarea", section: "Service", order: 75 }

  x.service.responseFormat:
    type: string
    label: "Response Envelope"
    description: >-
      Standard JSON response shape for ALL endpoints on this service.
      Example success envelope: data with type T and optional meta containing cursor, total, page.
      Example error envelope: error with code (e.g. VALIDATION_ERROR), message, and optional details array with field and issue.
      Include: pagination wrapper shape, list envelope, empty response (204 vs data null),
      and standard headers returned (X-Request-ID, X-RateLimit-Remaining).
      Consistent envelope prevents frontend from needing per-endpoint response parsing.
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "code", section: "Service", order: 85 }

  x.service.gracefulShutdown:
    type: string
    label: "Graceful Shutdown"
    description: "What happens when the service receives SIGTERM. Include: stop accepting new connections, drain in-flight requests (with timeout, e.g. 30s), close DB connection pools, flush log buffers, deregister from service discovery, and exit. Critical for zero-downtime deployments. Note any long-running operations that need special handling (background jobs, websocket connections, file uploads in progress)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component"] }
    ui: { widget: "textarea", section: "Service", order: 92 }

  # ══════════════════════════════════
  # MULTI-TENANCY FIELDS
  # ══════════════════════════════════
  x.tenant.isolation:
    type: string
    label: "Tenant Isolation"
    description: "Data isolation model. 'shared' = single DB with tenant_id column on every table. 'schema-per-tenant' = separate Postgres schema per tenant. 'db-per-tenant' = separate database per tenant. 'row-level' = RLS policies enforce isolation. Choice affects query patterns, migrations, connection pooling, and data export."
    enum: ["shared", "schema-per-tenant", "db-per-tenant", "row-level"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component", "datastore"] }
    ui: { widget: "select", section: "Multi-Tenancy", order: 10 }

  x.tenant.strategy:
    type: string
    label: "Tenancy Implementation"
    description: "Detailed implementation of tenant isolation. Describe: how tenant ID is extracted from requests (JWT claim, header, subdomain), how it propagates through the call chain, how DB queries are scoped (middleware that sets search_path, WHERE clause injection, RLS), and edge cases (cross-tenant operations, admin access, tenant provisioning/deprovisioning)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component", "datastore"] }
    ui: { widget: "textarea", section: "Multi-Tenancy", order: 20 }

  # ══════════════════════════════════
  # DOCKER / CONTAINER FIELDS
  # ══════════════════════════════════
  x.docker.image:
    type: string
    label: "Docker Image"
    description: "Full image name with tag or digest (e.g. formforge/api:latest, 123456789012.dkr.ecr.us-east-1.amazonaws.com/api:v2.1.0). Include base image used in Dockerfile (e.g. node:20-alpine) if relevant to runtime behavior."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["container"] }
    ui: { widget: "text", section: "Docker", order: 10 }

  x.docker.port:
    type: string
    label: "Exposed Port"
    description: "Container port mapping (e.g. 3001:3001, or just 3001 for internal). Include both the container port and any host port mapping. If multiple ports are exposed (e.g. HTTP + debug), list all."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["container"] }
    ui: { widget: "text", section: "Docker", order: 20 }

  x.docker.env:
    type: string
    label: "Environment Variables"
    description: "Runtime environment variables injected into the container. Format as KEY=value per line. Include secrets references (e.g. from AWS Secrets Manager or SSM Parameter Store), database URLs, service discovery endpoints, and feature flags. Mark which are sensitive."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["container"] }
    ui: { widget: "code", section: "Docker", order: 30 }

  x.docker.healthCheck:
    type: string
    label: "Health Check"
    description: "Container health check command or HTTP endpoint. Include interval, timeout, retries, and start period. Example: CMD curl -f http://localhost:3001/health || exit 1, interval 30s, timeout 5s, retries 3, start-period 10s."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["container"] }
    ui: { widget: "text", section: "Docker", order: 40 }

  x.docker.resources:
    type: string
    label: "Resource Limits"
    description: "CPU and memory limits/reservations for the container. Format: cpu=256 (0.25 vCPU), memory=512MB. Include both soft limits (reservation) and hard limits (limit). These determine scaling behavior and OOM kill thresholds."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["container"] }
    ui: { widget: "text", section: "Docker", order: 50 }

  # ══════════════════════════════════
  # ECS FIELDS
  # ══════════════════════════════════
  x.ecs.cluster:
    type: string
    label: "ECS Cluster"
    description: "ECS cluster name or ARN where this service runs. Determines networking (VPC, subnets), capacity providers, and shared infrastructure."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["container"] }
    ui: { widget: "text", section: "ECS", order: 10 }

  x.ecs.service:
    type: string
    label: "ECS Service"
    description: "ECS service name. Include desired count, min/max for auto-scaling, deployment configuration (minimum healthy percent, maximum percent), and rolling update strategy."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["container"] }
    ui: { widget: "text", section: "ECS", order: 20 }

  x.ecs.launchType:
    type: string
    label: "Launch Type"
    description: "FARGATE = serverless, AWS manages infrastructure. EC2 = self-managed instances, more control over placement and GPU access."
    enum: ["FARGATE", "EC2"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["container"] }
    ui: { widget: "select", section: "ECS", order: 30 }

  # ══════════════════════════════════
  # AWS FIELDS
  # ══════════════════════════════════
  x.aws.service:
    type: string
    label: "AWS Service"
    description: "Primary AWS service backing this component. Determines IaC resource type, IAM permissions needed, monitoring dashboards, and cost model."
    enum: ["ecs", "rds", "elasticache", "s3", "sqs", "cloudfront", "alb", "cognito", "cloudwatch", "sns", "route53"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["container", "datastore", "cdn", "queue"] }
    ui: { widget: "select", section: "AWS", order: 10 }

  x.aws.region:
    type: string
    label: "AWS Region"
    description: "AWS region (e.g. us-east-1). Affects latency, data residency compliance, and multi-region failover design."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["container", "datastore", "cdn", "queue"] }
    ui: { widget: "text", section: "AWS", order: 20 }

  # ══════════════════════════════════
  # DATABASE FIELDS (datastore nodes)
  # ══════════════════════════════════
  x.db.engine:
    type: string
    label: "Database Engine"
    description: "Database technology. Determines query language, driver library, connection pooling strategy, and available features (JSONB, full-text search, pub/sub)."
    enum: ["postgresql", "mysql", "redis", "dynamodb", "elasticsearch"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "select", section: "Database", order: 10 }

  x.db.version:
    type: string
    label: "Engine Version"
    description: "Specific version (e.g. PostgreSQL 15.4, Redis 7.2). Version determines available features, syntax, and compatible client library versions."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "text", section: "Database", order: 20 }

  x.db.multiTenant:
    type: string
    label: "Multi-Tenant Strategy"
    description: "How tenant isolation is implemented at the database level. 'shared-tables' = tenant_id column, requires WHERE clause on every query. 'schema-per-tenant' = SET search_path per connection. 'db-per-tenant' = separate connection string per tenant. Each has different migration, backup, and performance characteristics."
    enum: ["shared-tables", "schema-per-tenant", "db-per-tenant"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "select", section: "Database", order: 30 }

  x.db.schema:
    type: string
    label: "Schema Definition"
    description: "Table/collection definitions with columns, types, constraints, and relationships. Use SQL DDL, Prisma schema, or structured description. Include: primary keys, foreign keys, unique constraints, NOT NULL constraints, default values, CHECK constraints, and indexes. For NoSQL, describe document shape and access patterns."
    format: code
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "code", section: "Database", order: 35 }

  x.db.tables:
    type: string
    label: "Key Tables / Collections"
    description: >-
      List primary tables or collections with their purpose, row counts (order of magnitude),
      growth rate, and access patterns. Format: table_name - purpose, ~N rows, read-heavy/write-heavy.
      For Redis, describe key patterns (e.g. session:<id>, cache:forms:<tenant>:<formId>).
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "textarea", section: "Database", order: 40 }

  x.db.indexes:
    type: string
    label: "Key Indexes"
    description: "Critical indexes that support query performance. Format: index_name ON table(columns) - supports which query pattern. Include composite indexes, partial indexes, and any covering indexes. Note indexes that are critical for tenant-scoped queries."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "textarea", section: "Database", order: 50 }

  x.db.migrations:
    type: string
    label: "Migration Strategy"
    description: "How schema changes are applied. Tool used (Prisma Migrate, Flyway, knex migrations), naming convention, rollback approach, zero-downtime migration patterns (e.g. expand-contract for column renames), and multi-tenant considerations (apply per-schema vs global)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "textarea", section: "Database", order: 55 }

  x.db.connectionPool:
    type: string
    label: "Connection Pool Config"
    description: "Connection pooling configuration: pool size (min/max), idle timeout, connection timeout, and whether using an external pooler (PgBouncer, RDS Proxy). Include per-tenant connection limits if applicable. Important for preventing connection exhaustion under load."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "text", section: "Database", order: 60 }

  x.db.orm:
    type: string
    label: "ORM / Query Builder"
    description: "Database access library. Examples: 'Prisma' (schema-first, migrations, type-safe client), 'Drizzle ORM' (TypeScript-first, SQL-like), 'Knex.js' (query builder, manual migrations), 'TypeORM' (decorators, active record or repository), 'raw pg client' (node-postgres). Include version, and whether using raw SQL alongside the ORM for complex queries. This determines import patterns, query syntax, and migration tooling in generated code."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "text", section: "Database", order: 25 }

  x.db.accessPatterns:
    type: string
    label: "Access Patterns"
    description: "How data is read and written in practice, which drives index design and caching decisions. Include: (1) Read:write ratio (e.g. 100:1 read-heavy). (2) Hot key patterns (e.g. popular forms get 90% of reads). (3) Query types: point lookups by PK, range scans by date, full-text search, aggregations. (4) Peak throughput (reads/sec, writes/sec). (5) Common JOINs or multi-table queries. (6) Tenant skew (some tenants have 1000x more data). Example: 'Read-heavy 50:1. Hot path: GET form by ID (100k/min). Submissions write-heavy during campaigns. JOIN forms+questions on every form load.'."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "textarea", section: "Database", order: 45 }

  x.db.retention:
    type: string
    label: "Data Retention & Cleanup"
    description: "How long data is kept and how it's cleaned up. For each data type: retention period, cleanup mechanism, and compliance driver. Example: 'Sessions: 24h TTL in Redis. Audit logs: 7 years in cold storage (SOC2). Soft-deleted records: 30 days then hard delete via nightly cron. Submissions: retained until tenant deletes, then 90-day grace period. PII export: must support GDPR data export within 72h and right-to-erasure.'."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "textarea", section: "Database", order: 65 }

  x.db.seedData:
    type: string
    label: "Seed Data & Test Fixtures"
    description: "Data needed to bootstrap dev and test environments. Include: (1) System seed data applied on first deploy (default admin user, plan tiers, feature flags). (2) Dev seed data for local development (sample tenant with forms, submissions, users). (3) Test fixtures for integration tests (minimal dataset per test scenario, factory functions). (4) Reference data (timezone list, country codes, form field types). Format: describe each dataset, its purpose, and when it's applied."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "textarea", section: "Database", order: 70 }

  # ══════════════════════════════════
  # CACHE FIELDS
  # ══════════════════════════════════
  x.cache.strategy:
    type: string
    label: "Cache Strategy"
    description: "Caching pattern. 'cache-aside' = app checks cache, misses fall through to DB. 'write-through' = writes update cache and DB. 'write-behind' = writes go to cache, async flush to DB. 'read-through' = cache fetches from DB on miss. Choice affects consistency guarantees and complexity."
    enum: ["write-through", "write-behind", "read-through", "cache-aside"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "select", section: "Cache", order: 10 }

  x.cache.ttl:
    type: string
    label: "TTL"
    description: "Time-to-live for cached entries. Use duration format (e.g. 5m, 1h, 24h). Consider: stale data tolerance, cache stampede prevention (jittered TTL), and whether different data types need different TTLs."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "duration", section: "Cache", order: 20 }

  x.cache.eviction:
    type: string
    label: "Eviction Policy"
    description: "Cache eviction strategy (e.g. LRU, LFU, allkeys-lru, volatile-ttl). Include max memory limit, what happens when limit is reached, and any manual invalidation patterns (e.g. bust cache on write, publish invalidation event)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "text", section: "Cache", order: 30 }

  x.cache.keyPattern:
    type: string
    label: "Key Pattern"
    description: >-
      Redis/cache key naming convention. Include tenant scoping, versioning, and examples.
      E.g. <tenant>:forms:<formId>:v2, session:<sessionId>, ratelimit:<ip>:<endpoint>.
      Consistent naming prevents key collisions and enables targeted invalidation.
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "text", section: "Cache", order: 40 }

  # ══════════════════════════════════
  # QUEUE FIELDS (queue nodes)
  # ══════════════════════════════════
  x.queue.type:
    type: string
    label: "Queue Type"
    description: "SQS queue type. 'standard' = at-least-once delivery, best-effort ordering, nearly unlimited throughput. 'fifo' = exactly-once processing, strict ordering within message group, 300 msg/s (3000 with batching). Choose FIFO when order matters or duplicates are unacceptable."
    enum: ["standard", "fifo"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["queue"] }
    ui: { widget: "select", section: "Queue", order: 10 }

  x.queue.dlq:
    type: string
    label: "Dead Letter Queue"
    description: "DLQ name or ARN for messages that fail processing after max retries. Include: DLQ alarm threshold, how DLQ messages are investigated/replayed, and retention period. Every production queue should have a DLQ."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["queue"] }
    ui: { widget: "text", section: "Queue", order: 20 }

  x.queue.maxRetries:
    type: number
    label: "Max Retries"
    description: "Maximum delivery attempts before moving message to DLQ. Typical: 3-5 for idempotent consumers. Consider: is the failure transient (retry helps) or permanent (retry wastes resources)?"
    appliesTo: { nodes: true, edges: false, nodeKinds: ["queue"] }
    ui: { widget: "number", section: "Queue", order: 30 }

  x.queue.visibilityTimeout:
    type: string
    label: "Visibility Timeout"
    description: "How long a message is hidden from other consumers after being received. Must be longer than the expected processing time. If processing takes 30s, set to at least 60s. Too short = duplicate processing. Too long = slow recovery from crashed consumers."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["queue"] }
    ui: { widget: "duration", section: "Queue", order: 40 }

  x.queue.messageSchema:
    type: string
    label: "Message Schema"
    description: >-
      JSON schema or TypeScript interface for message payloads. Include: required fields,
      field types with constraints, envelope format (e.g. type, version, payload, metadata fields),
      and versioning strategy for schema evolution. Consumers must handle unknown fields gracefully.
    format: code
    appliesTo: { nodes: true, edges: false, nodeKinds: ["queue"] }
    ui: { widget: "code", section: "Queue", order: 50 }

  x.queue.idempotency:
    type: string
    label: "Idempotency Strategy"
    description: "How consumers handle duplicate messages (at-least-once delivery). Common patterns: idempotency key stored in DB with unique constraint, check-then-act with optimistic locking, or naturally idempotent operations (upserts). Describe the deduplication mechanism and time window."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["queue"] }
    ui: { widget: "textarea", section: "Queue", order: 60 }

  # ══════════════════════════════════
  # API ENDPOINT FIELDS (interface nodes)
  # ══════════════════════════════════
  x.api.method:
    type: string
    label: "HTTP Method"
    description: "HTTP verb. GET = read, idempotent, cacheable. POST = create or action, not idempotent. PUT = full replace, idempotent. PATCH = partial update, may not be idempotent. DELETE = remove, idempotent."
    enum: ["GET", "POST", "PUT", "PATCH", "DELETE"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "select", section: "API", order: 10 }

  x.api.path:
    type: string
    label: "HTTP Path"
    description: "URL path with parameter placeholders (e.g. /api/forms/:formId/submissions). Use colon prefix for path params. Include version prefix if applicable (e.g. /api/v1/). Path should follow RESTful conventions: plural nouns for collections, singular actions as verbs."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "text", section: "API", order: 20 }

  x.api.requestBody:
    type: string
    label: "Request Body Schema"
    description: "Full JSON schema or TypeScript interface for the request body. Include: all fields with types and constraints (min/max length, regex patterns, allowed values), required vs optional fields, nested object shapes, and array item schemas. For file uploads, specify multipart field names and size limits."
    format: json
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "code", section: "API", order: 30 }

  x.api.responseBody:
    type: string
    label: "Success Response Schema"
    description: >-
      JSON schema for the 2xx success response body. Include: all fields returned,
      pagination envelope (for list endpoints: data array, cursor, hasMore),
      and any computed/derived fields. Specify which fields are always present vs conditionally included.
    format: json
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "code", section: "API", order: 40 }

  x.api.auth:
    type: string
    label: "Auth Required"
    description: "Authentication mechanism. 'none' = public endpoint. 'jwt' = Bearer token in Authorization header, validate signature + expiry + claims. 'api-key' = X-API-Key header, look up in DB. 'session' = cookie-based session. Determines which middleware to apply."
    enum: ["none", "jwt", "api-key", "session"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "select", section: "API", order: 50 }

  x.api.errorResponses:
    type: string
    label: "Error Responses"
    description: "All non-2xx responses this endpoint can return. Format: STATUS_CODE - when it occurs - response body. Include: 400 (validation errors with field-level details), 401 (expired/missing token), 403 (insufficient permissions), 404 (resource not found), 409 (conflict/duplicate), 422 (business rule violation), 429 (rate limited), 500 (unexpected). Be specific about when each occurs."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "code", section: "API", order: 55 }

  x.api.validation:
    type: string
    label: "Validation Rules"
    description: "Input validation beyond type checking. Include: field-level rules (email format, password strength, string length limits, numeric ranges), cross-field validation (endDate > startDate), business rules (max 100 questions per form, unique slug per tenant), and sanitization requirements (HTML stripping, SQL injection prevention)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "textarea", section: "API", order: 60 }

  x.api.queryParams:
    type: string
    label: "Query Parameters"
    description: "Supported query string parameters with types, defaults, and constraints. For list endpoints include: pagination (cursor, limit with max), sorting (sortBy, sortOrder), filtering (status, dateRange, search), and field selection (fields=id,name). Format: param_name: type - description (default: X)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "textarea", section: "API", order: 65 }

  x.api.rateLimit:
    type: string
    label: "Rate Limit"
    description: "Rate limiting configuration for this endpoint. Format: N requests per window (e.g. 100/min per tenant, 10/min per IP for auth). Include: limit scope (per-tenant, per-user, per-IP), response headers (X-RateLimit-*), and behavior when exceeded (429 with Retry-After header)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "text", section: "API", order: 70 }

  x.api.pagination:
    type: string
    label: "Pagination Strategy"
    description: >-
      How list results are paginated. 'cursor' = opaque cursor token, best for real-time data (recommended).
      'offset' = skip/limit, allows jumping to page but degrades on large datasets. Include: default page size,
      max page size, response envelope shape (data, cursor, hasMore, totalCount fields).
    enum: ["cursor", "offset", "none"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "select", section: "API", order: 75 }

  x.api.permissions:
    type: string
    label: "Authorization / Permissions"
    description: "Who can call this endpoint and under what conditions. Include: required roles or permissions (e.g. workspace.admin, form.write), resource ownership checks (user can only access their own tenant's data), and any conditional access rules (e.g. published forms are publicly readable, draft forms require auth)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "textarea", section: "API", order: 80 }

  x.api.examples:
    type: string
    label: "Example Request/Response"
    description: >-
      One or two concrete examples showing a realistic request and its expected response.
      This is the single most useful field for AI code generation. Format as HTTP with method,
      path, headers, body with realistic data (not lorem ipsum), then the full response with
      status, headers, body. Show both success and error cases. Include field names, types,
      and realistic values. Show the complete request-response cycle including error scenarios
      like validation failures with specific status codes and error messages.
    format: code
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "code", section: "API", order: 85 }

  x.api.sideEffects:
    type: string
    label: "Side Effects"
    description: >-
      Actions triggered beyond the primary database write and response. For each side effect specify:
      (1) What triggers it (always, conditionally).
      (2) What happens (event published to queue with payload shape, email sent via template,
      cache key invalidated, webhook fired, audit log written).
      (3) Sync vs async (does the response wait for it?).
      (4) Failure handling (should side effect failure fail the request, or log and continue?).
      Example: On form publish, publish FormPublished event to SQS with formId, tenantId, publishedAt.
      Async. Log on failure, do not fail request. Invalidate cache key for that form.
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "textarea", section: "API", order: 90 }

  x.api.caching:
    type: string
    label: "Caching Behavior"
    description: "HTTP caching strategy. Include: Cache-Control header value (e.g. 'public, max-age=300, s-maxage=600' for CDN-cached reads, 'no-store' for private data), ETag generation (hash of response body, or record version field), conditional request support (304 Not Modified), CDN caching (which responses are CDN-safe), and invalidation (what write operations bust this cache). For list endpoints, usually 'no-store' or short TTL. For public read-only resources, aggressive caching."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "textarea", section: "API", order: 92 }

  x.api.idempotency:
    type: string
    label: "Idempotency"
    description: "How repeated calls with the same intent produce the same result. For POST/create endpoints: accept Idempotency-Key header, store key+response in DB with TTL, return stored response on duplicate. For PUT/PATCH: naturally idempotent via full replacement or version-checked update (optimistic locking with If-Match ETag). For DELETE: return 204 whether resource existed or not. Describe the deduplication mechanism, key format, and storage TTL."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interface"] }
    ui: { widget: "textarea", section: "API", order: 95 }

  # ══════════════════════════════════
  # UI SCREEN FIELDS (ui nodes)
  # ══════════════════════════════════
  x.ui.route:
    type: string
    label: "Route / Path"
    description: "React Router path pattern (e.g. /dashboard, /forms/:id/edit). Include dynamic segments with colon prefix. Nested routes should show the full path. This determines the URL users see and share."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "text", section: "Screen", order: 10 }

  x.ui.pageType:
    type: string
    label: "Page Type"
    description: "High-level layout pattern. 'list' = table/grid with filtering and pagination. 'detail' = single entity view. 'form' = data entry with validation. 'editor' = rich interactive editing (drag-drop, WYSIWYG). 'dashboard' = summary widgets and quick actions. 'wizard' = multi-step flow. 'settings' = grouped preferences. 'auth' = login/signup. 'modal' = overlay dialog."
    enum: ["form", "list", "detail", "dashboard", "modal", "wizard", "settings", "auth", "editor", "embed"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "select", section: "Screen", order: 20 }

  x.ui.stateManagement:
    type: string
    label: "State Management"
    description: "Libraries and patterns for state. Specify: global state tool (Zustand, Redux, Context), server state (React Query, SWR), form state (React Hook Form, Formik), and local component state. Include cache invalidation strategy (when to refetch after mutations)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "text", section: "Screen", order: 30 }

  x.ui.components:
    type: string
    label: "Key Components"
    description: "Major React components rendered on this screen. List each with its responsibility. Include: layout components (headers, sidebars), data display components (tables, cards, charts), interactive components (forms, modals, drag-drop zones), and shared components reused from a component library."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "textarea", section: "Screen", order: 40 }

  x.ui.dataSources:
    type: string
    label: "Data Sources"
    description: "API endpoints this screen fetches data from. Format: METHOD /path - what data, when fetched (on mount, on action, polling interval). Include: loading states, error handling per request, and data transformation before rendering."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "textarea", section: "Screen", order: 50 }

  x.ui.emptyStates:
    type: string
    label: "Empty & Error States"
    description: "What the user sees when: data is loading (skeleton, spinner), no data exists (empty state with CTA), an error occurs (error boundary with retry), or they lack permission (403 page). Each state should have specific copy and actions. Empty states are critical for onboarding."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "textarea", section: "Screen", order: 55 }

  x.ui.permissions:
    type: string
    label: "Access Control"
    description: "Who can see this screen and what conditional UI is shown. Include: required auth state (logged in, specific role, specific plan tier), elements hidden/disabled based on permissions, and redirect behavior for unauthorized users. Feature flags that gate visibility."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "textarea", section: "Screen", order: 60 }

  x.ui.responsive:
    type: string
    label: "Responsive Behavior"
    description: "How the layout adapts to screen sizes. Describe breakpoints and layout changes: what collapses, stacks, or hides on mobile/tablet. Is the screen usable on mobile or desktop-only? Any touch-specific interactions (swipe, long press)?"
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "textarea", section: "Screen", order: 65 }

  x.ui.accessibility:
    type: string
    label: "Accessibility Requirements"
    description: "A11y requirements. Include: keyboard navigation flow (tab order, arrow key behavior), screen reader announcements (aria-live regions for dynamic content), focus management (where focus goes after modal open/close, after form submit), color contrast requirements, and reduced motion preferences."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "textarea", section: "Screen", order: 70 }

  x.ui.designSystem:
    type: string
    label: "Design System / Component Library"
    description: >-
      UI framework and component library that determines JSX patterns and class names in generated code.
      Examples: Tailwind CSS + Shadcn/ui (utility classes, Radix primitives), MUI v5 (sx prop,
      styled components, theme), Chakra UI (style props), Ant Design (ConfigProvider).
      Include: import patterns, theme customization, dark mode approach, and any wrapper components.
      This is critical because it determines every line of markup the AI generates.
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "text", section: "Screen", order: 25 }

  x.ui.urlState:
    type: string
    label: "URL State Management"
    description: "Query parameters and URL hash state that this screen reads and writes. For each param: name, type, default, description. Example: ?page=1&limit=25&sort=createdAt&order=desc&status=active&q=search+term. Include: which params persist across navigation (useSearchParams), how back/forward works, whether filters sync to URL for shareability, and deep-linking requirements (someone pastes the URL and sees the exact same view)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "textarea", section: "Screen", order: 45 }

  x.ui.realtime:
    type: string
    label: "Real-time Updates"
    description: "How this screen receives live data without user-initiated refresh. Options: (1) Polling - which queries, interval (e.g. refetch submissions list every 10s via React Query refetchInterval). (2) SSE - EventSource URL, event types handled. (3) WebSocket - channel/room, message types, reconnection. (4) Optimistic + background sync. Include: stale data indicator (show 'last updated 30s ago'), reconnection strategy, and what happens during network outage (offline banner, queue mutations)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "textarea", section: "Screen", order: 52 }

  x.ui.errorRecovery:
    type: string
    label: "Error Recovery"
    description: "Specific error handling for this screen beyond generic error boundaries. Include: per-API-call error handling (what error from GET /forms means for the UI), retry behavior (automatic retry with backoff for transient errors), partial failure handling (some data loads, some fails - show what you can), session expiry (redirect to login, preserve URL for redirect-back), and rate limit handling (show 'Too many requests, retry in Xs')."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["ui"] }
    ui: { widget: "textarea", section: "UX", order: 57 }

  # ══════════════════════════════════
  # INTERACTION FIELDS
  # ══════════════════════════════════
  x.interaction.action:
    type: string
    label: "User Action"
    description: "What the user does in human-readable terms (e.g. 'Clicks Save to persist form changes', 'Drags a question from palette to canvas', 'Submits the contact form'). This becomes the top-level description in the implementation prompt."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interaction"] }
    ui: { widget: "text", section: "Interaction", order: 10 }

  x.interaction.element:
    type: string
    label: "UI Element"
    description: "The specific DOM element or React component that receives the interaction (e.g. 'SaveButton', 'DragHandle on QuestionCard', 'form#contact-form'). Include its visual location on the screen."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interaction"] }
    ui: { widget: "text", section: "Interaction", order: 20 }

  x.interaction.trigger:
    type: string
    label: "Trigger Type"
    description: "DOM event that initiates this interaction."
    enum: ["click", "submit", "hover", "scroll", "keypress", "focus", "blur", "drag", "drop", "timer", "load"]
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interaction"] }
    ui: { widget: "select", section: "Interaction", order: 30 }

  x.interaction.validation:
    type: string
    label: "Pre-flight Validation"
    description: "Client-side validation that must pass before the action proceeds. Include: which fields are validated, validation rules (required, format, length), when validation runs (on blur, on submit, real-time), and how errors display (inline below field, toast, summary at top). Describe if validation is sync or async (e.g. checking username availability)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interaction"] }
    ui: { widget: "textarea", section: "Interaction", order: 35 }

  x.interaction.successBehavior:
    type: string
    label: "Success Behavior"
    description: "Exactly what happens when the action succeeds. Include: UI updates (optimistic update, refetch query, update local state), navigation (redirect to which route, with what params), user feedback (toast message text, animation), side effects (invalidate cache, update other components, analytics event), and timing (immediate vs after animation)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interaction"] }
    ui: { widget: "textarea", section: "Interaction", order: 40 }

  x.interaction.errorBehavior:
    type: string
    label: "Error Behavior"
    description: "What happens when the action fails. Cover each error scenario: network failure (show retry button, offline indicator), validation error (highlight fields, show messages), auth error (redirect to login), rate limit (show countdown), conflict (show diff/merge UI), and server error (generic error toast with support link). Include whether to rollback optimistic updates."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interaction"] }
    ui: { widget: "textarea", section: "Interaction", order: 50 }

  x.interaction.loading:
    type: string
    label: "Loading State"
    description: "Visual feedback during the async operation. Options: disable button + show spinner, show skeleton of expected result (optimistic), progress bar (for uploads), overlay with cancel option. Specify duration thresholds: instant (<200ms, no indicator), short (200ms-1s, subtle spinner), long (>1s, prominent loading state with messaging)."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interaction"] }
    ui: { widget: "text", section: "Interaction", order: 60 }

  x.interaction.confirmation:
    type: string
    label: "Confirmation Required"
    description: "Whether a confirmation dialog is shown before proceeding. Describe: trigger condition (always, only for destructive actions), dialog title and message, confirm/cancel button labels, and whether it includes a text input confirmation (e.g. type workspace name to delete). Leave empty if no confirmation needed."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interaction"] }
    ui: { widget: "textarea", section: "Interaction", order: 65 }

  x.interaction.optimisticUpdate:
    type: string
    label: "Optimistic Update"
    description: "If the UI updates before the server confirms. Describe: what changes immediately in the UI, how to rollback on failure (revert to previous state, show error with undo), and which React Query / Zustand mutations to apply. Optimistic updates improve perceived performance but add complexity."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interaction"] }
    ui: { widget: "textarea", section: "Interaction", order: 70 }

  x.interaction.analytics:
    type: string
    label: "Analytics Events"
    description: >-
      Analytics events fired when this interaction occurs. For each event:
      (1) Event name following convention (e.g. snake_case: form_submitted, question_reordered).
      (2) Properties sent (e.g. formId, questionCount, duration_ms with their types).
      (3) Which provider (Segment track, Amplitude logEvent, PostHog capture).
      (4) Conditions: always fire, or only on success? Include any A/B test variant properties.
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interaction"] }
    ui: { widget: "textarea", section: "Interaction", order: 75 }

  x.interaction.debounce:
    type: string
    label: "Debounce / Throttle"
    description: "Rate limiting for this interaction trigger. 'debounce 300ms' = wait 300ms after last keystroke before firing (search-as-you-type). 'throttle 100ms' = fire at most once per 100ms (scroll/resize handlers, drag events). Include: which function is debounced, leading/trailing edge behavior, and cancel-on-unmount cleanup to prevent memory leaks."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["interaction"] }
    ui: { widget: "text", section: "Interaction", order: 80 }

  # ══════════════════════════════════
  # SECURITY FIELDS
  # ══════════════════════════════════
  x.security.dataClassification:
    type: string
    label: "Data Classification"
    description: "Sensitivity level of data handled. 'none' = public. 'internal' = company-only. 'pii' = personally identifiable (names, emails, addresses) requiring GDPR/CCPA compliance, encryption, audit logging, and data retention policies. 'pci' = payment card data requiring PCI-DSS compliance. 'phi' = protected health information requiring HIPAA compliance."
    enum: ["none", "internal", "pii", "pci", "phi"]
    appliesTo: { nodes: true, edges: true, nodeKinds: ["component", "datastore", "container", "queue", "interface", "cdn"], edgeKinds: ["calls", "triggers", "routes", "reads", "writes", "serves", "authenticates", "publishes"] }
    ui: { widget: "select", section: "Security", order: 10 }

  x.security.encryptionAtRest:
    type: boolean
    label: "Encryption at Rest"
    description: "Whether data is encrypted when stored. Required for PII/PCI/PHI. Implementation: AWS RDS uses KMS, S3 uses SSE-S3/SSE-KMS, Redis uses at-rest encryption. Affects key rotation and backup procedures."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["datastore"] }
    ui: { widget: "checkbox", section: "Security", order: 20 }
    default: true

  # ══════════════════════════════════
  # DOCUMENTATION FIELDS
  # ══════════════════════════════════
  x.docs.description:
    type: string
    label: "Implementation Description"
    description: "Detailed description of this component's purpose, behavior, and key requirements. This is the primary free-text field that feeds into AI implementation prompts. Be specific: what it does, why it exists, key business rules, and non-obvious requirements. The more detail here, the better the generated implementation."
    appliesTo: { nodes: true, edges: true }
    ui: { widget: "textarea", section: "Documentation", order: 10 }

  x.docs.notes:
    type: string
    label: "Implementation Notes (Markdown)"
    description: "Extended notes in markdown format. Use for: code examples, decision rationale, known limitations, TODOs, links to related PRs or issues, and anything that doesn't fit in structured fields. Supports headings, code blocks, lists, and links."
    format: markdown
    appliesTo: { nodes: true, edges: false }
    ui: { widget: "markdown", section: "Documentation", order: 20 }

  x.docs.adr:
    type: string
    label: "ADR URL"
    description: "Link to Architecture Decision Record explaining why this component exists and key design choices. Helps AI understand constraints and tradeoffs that aren't obvious from the code."
    format: uri
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component", "datastore", "interface", "container", "queue"] }
    ui: { widget: "url", section: "Documentation", order: 30 }

  x.docs.edgeCases:
    type: string
    label: "Edge Cases & Boundary Conditions"
    description: "Known edge cases that the implementation must handle correctly. Examples: empty arrays vs null, unicode in form field names, concurrent edits to the same form, timezone handling across tenants, max limits (form questions, submission size), what happens at scale boundaries. These are the scenarios that cause bugs if not explicitly handled."
    appliesTo: { nodes: true, edges: true }
    ui: { widget: "textarea", section: "Documentation", order: 35 }

  x.docs.testingStrategy:
    type: string
    label: "Testing Strategy"
    description: "How this component should be tested. Include: unit test targets (pure functions, validators, transformers), integration test scenarios (API endpoint with DB, queue consumer with real SQS), key test fixtures needed, and any property-based or fuzz testing for input handling. Specify test framework (Jest, Vitest, Playwright) if relevant."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component", "interface", "datastore", "queue", "container"] }
    ui: { widget: "textarea", section: "Documentation", order: 40 }

  x.docs.constraints:
    type: string
    label: "Performance & SLA Constraints"
    description: "Performance requirements and SLAs this component must meet. Include: response time targets (p50, p95, p99), throughput requirements (requests/sec), availability target (99.9%), resource budgets (max memory, CPU), and any cold-start considerations. These constraints drive implementation choices like caching, connection pooling, and async processing."
    appliesTo: { nodes: true, edges: false, nodeKinds: ["component", "interface", "datastore", "queue", "container"] }
    ui: { widget: "textarea", section: "Documentation", order: 45 }

  # ══════════════════════════════════
  # EDGE-ONLY: CONNECTION FIELDS
  # ══════════════════════════════════
  x.protocol:
    type: string
    label: "Protocol"
    description: "Communication protocol. 'https' = REST over TLS. 'http' = internal unencrypted (only within VPC). 'grpc' = Protocol Buffers over HTTP/2. 'sql' = database wire protocol. 'kv' = key-value protocol (Redis RESP). 'event' = async event/message. 'ws' = WebSocket for bidirectional real-time."
    enum: ["https", "http", "grpc", "sql", "kv", "event", "ws"]
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers", "routes", "reads", "writes", "serves", "authenticates", "authorizes", "subscribes", "caches"] }
    ui: { widget: "select", section: "Connection", order: 10 }

  x.auth.mechanism:
    type: string
    label: "Auth Mechanism"
    description: "How the caller authenticates to the target. 'jwt' = Bearer token in Authorization header. 'cookie' = session cookie. 'api-key' = key in header or query param. 'oauth2' = OAuth2 flow. 'sigv4' = AWS Signature V4. 'mtls' = mutual TLS with client certificates. 'none' = no auth (internal trusted network only)."
    enum: ["none", "cookie", "jwt", "api-key", "oauth2", "sigv4", "mtls"]
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers", "routes", "reads", "writes", "serves", "authenticates", "authorizes"] }
    ui: { widget: "select", section: "Connection", order: 20 }

  x.auth.scopes:
    type: string
    label: "Auth Scopes / Permissions"
    description: "Required OAuth2 scopes, IAM permissions, or RBAC roles for this connection. E.g. 'forms:read forms:write', 'sqs:SendMessage sqs:ReceiveMessage'. Determines what the caller is authorized to do on the target."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers", "authenticates", "authorizes"] }
    ui: { widget: "text", section: "Connection", order: 30 }

  x.security.encryptionInTransit:
    type: boolean
    label: "Encryption in Transit"
    description: "Whether data is encrypted during transmission (TLS/SSL). Required for any connection carrying PII/PCI/PHI or crossing trust boundaries. Should be true for all production connections except localhost/loopback."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers", "routes", "reads", "writes", "serves", "authenticates"] }
    ui: { widget: "checkbox", section: "Security", order: 30 }
    default: true

  # ══════════════════════════════════
  # EDGE-ONLY: HTTP FIELDS
  # ══════════════════════════════════
  x.http.method:
    type: string
    label: "HTTP Method"
    description: "HTTP verb used for this specific connection. May differ from the interface's method when an intermediary transforms the request."
    enum: ["GET", "POST", "PUT", "PATCH", "DELETE"]
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers", "routes"] }
    ui: { widget: "select", section: "HTTP", order: 10 }

  x.http.path:
    type: string
    label: "HTTP Path"
    description: >-
      Specific URL path for this connection, including resolved parameters.
      May include query string patterns (e.g. /api/forms?tenantId=<tenantId>&status=published).
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers", "routes"] }
    ui: { widget: "text", section: "HTTP", order: 20 }

  x.http.contentType:
    type: string
    label: "Content-Type"
    description: "MIME type of the request body (e.g. application/json, multipart/form-data, application/x-www-form-urlencoded). Determines how the body is serialized and parsed."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers"] }
    ui: { widget: "text", section: "HTTP", order: 30 }

  x.http.headers:
    type: string
    label: "Required Headers"
    description: "Custom or required HTTP headers for this connection. Format: Header-Name: value-or-description. Include: Authorization pattern, tenant identification headers (X-Tenant-ID), correlation headers (X-Request-ID), content negotiation (Accept), and any custom headers the target requires."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers", "authenticates"] }
    ui: { widget: "textarea", section: "HTTP", order: 40 }

  # ══════════════════════════════════
  # EDGE-ONLY: PAYLOAD FIELDS
  # ══════════════════════════════════
  x.payload.format:
    type: string
    label: "Payload Format"
    description: "Serialization format. 'json' = most common for REST APIs. 'form-data' = URL-encoded form fields. 'multipart' = file uploads with mixed content. 'protobuf' = Protocol Buffers for gRPC. 'text' = plain text. 'binary' = raw bytes (images, files)."
    enum: ["json", "form-data", "multipart", "protobuf", "text", "binary"]
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers", "writes", "publishes"] }
    ui: { widget: "select", section: "Payload", order: 10 }

  x.payload.schema:
    type: string
    label: "Payload Schema"
    description: "JSON Schema or TypeScript interface describing the exact payload shape sent over this connection. Include field types, required fields, constraints, and example values. This is the contract between caller and callee."
    format: json
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "publishes"] }
    ui: { widget: "code", section: "Payload", order: 20 }

  x.payload.maxSize:
    type: string
    label: "Max Payload Size"
    description: "Maximum allowed payload size (e.g. 1MB, 10MB). Exceeding this should return 413 Payload Too Large. Consider: API gateway limits, load balancer limits, and server body parser limits must all be aligned. File upload endpoints may need higher limits."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "publishes"] }
    ui: { widget: "text", section: "Payload", order: 30 }

  x.payload.fields:
    type: string
    label: "Payload Fields Summary"
    description: "Human-readable list of payload fields with descriptions. Useful as a quick reference when the full schema is too verbose. Format: fieldName (type, required?) - description. Include notable constraints and default values."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["triggers", "reads", "writes"] }
    ui: { widget: "textarea", section: "Payload", order: 40 }

  x.response.schema:
    type: string
    label: "Response Schema"
    description: >-
      Shape of the success response returned over this connection. JSON Schema or TypeScript interface.
      Include: HTTP status code (200, 201, 204), response headers (Content-Type, Cache-Control, ETag),
      and complete body shape with all fields. For list responses include pagination envelope.
      Example: 200 OK with data containing id, name, status (draft or published), createdAt,
      and meta containing version number. This is the contract the caller parses.
    format: code
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers", "reads"] }
    ui: { widget: "code", section: "Payload", order: 25 }

  x.response.errors:
    type: string
    label: "Error Responses"
    description: >-
      All error responses the caller must handle for this connection. For each: HTTP status,
      condition, and body shape. Example: 400 with error code VALIDATION and field-level details
      for invalid input. 404 with NOT_FOUND code when resource does not exist. 409 with CONFLICT
      code for concurrent modification. 429 with Retry-After header when rate limited.
      Callers use this to implement proper error handling and user-facing error messages.
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers"] }
    ui: { widget: "code", section: "Payload", order: 27 }

  x.data.transform:
    type: string
    label: "Data Transformation"
    description: "How data is transformed between caller and callee over this connection. Include: field mapping (caller's 'userName' → callee's 'name'), type coercion (string dates → Date objects), aggregation (multiple records → summary), filtering (strip sensitive fields from response), and enrichment (add computed fields). Describe both request transformation (before sending) and response transformation (after receiving)."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers", "reads", "writes"] }
    ui: { widget: "textarea", section: "Payload", order: 35 }

  # ══════════════════════════════════
  # EDGE-ONLY: RELIABILITY FIELDS
  # ══════════════════════════════════
  x.retry.maxRetries:
    type: number
    label: "Max Retries"
    description: "Number of retry attempts on failure. 0 = no retries (fail fast). 2-3 for transient errors. Only retry on retryable errors (5xx, network timeout, connection refused). Never retry 4xx client errors. Consider circuit breaker for cascading failure protection."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "publishes"] }
    ui: { widget: "number", section: "Reliability", order: 10 }

  x.retry.backoff:
    type: string
    label: "Backoff Strategy"
    description: "'none' = immediate retry. 'linear' = fixed delay between retries (e.g. 1s, 2s, 3s). 'exponential' = doubling delay (e.g. 1s, 2s, 4s, 8s). 'jitter' = exponential with random jitter to prevent thundering herd. Exponential with jitter is recommended for most cases."
    enum: ["none", "linear", "exponential", "jitter"]
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "publishes"] }
    ui: { widget: "select", section: "Reliability", order: 20 }

  x.retry.dlq:
    type: string
    label: "Dead Letter Queue"
    description: "Where to send messages/requests that fail all retry attempts. Include: DLQ name, alerting on DLQ depth, and replay strategy (manual review, automated retry after fix)."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "publishes"] }
    ui: { widget: "text", section: "Reliability", order: 30 }

  x.retry.timeout:
    type: string
    label: "Request Timeout"
    description: "Maximum time to wait for a response before considering the request failed. Include connect timeout (e.g. 3s) and read timeout (e.g. 30s) separately. Timeout must be shorter than the caller's own timeout to prevent cascading timeouts. Use duration format (e.g. 5s, 30s, 2m)."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "triggers", "reads", "writes", "routes"] }
    ui: { widget: "duration", section: "Reliability", order: 35 }

  x.retry.circuitBreaker:
    type: string
    label: "Circuit Breaker"
    description: "Circuit breaker configuration to prevent cascading failures. Include: failure threshold (e.g. 5 failures in 60s), open duration (e.g. 30s before half-open), success threshold to close (e.g. 3 successes). When open, fail fast with a fallback response instead of waiting for timeouts."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls"] }
    ui: { widget: "text", section: "Reliability", order: 40 }

  # ══════════════════════════════════
  # EDGE-ONLY: NETWORK FIELDS
  # ══════════════════════════════════
  x.net.crossesBoundary:
    type: boolean
    label: "Crosses Trust Boundary"
    description: "Whether this connection crosses a network trust boundary (e.g. public internet to VPC, between AWS accounts, between VPCs). Boundary-crossing connections require: TLS, authentication, input validation, rate limiting, and WAF rules. Internal connections within a trust zone may relax some requirements."
    appliesTo: { edges: true, nodes: false, edgeKinds: ["calls", "routes", "serves", "authenticates"] }
    ui: { widget: "checkbox", section: "Network", order: 10 }
    default: false

validation:
  requiredByNodeKind:
    interface: ["x.api.path", "x.api.method"]
    datastore: ["x.security.dataClassification"]
    queue: ["x.queue.type"]
    component: ["x.service.language"]
  requiredByEdgeKind:
    calls: ["x.protocol"]
    triggers: ["x.protocol"]

forms:
  nodesByKind:
    ui:
      title: "UI Screen"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "tags"]
        - title: "Screen"
          fields: ["x.ui.route", "x.ui.pageType", "x.ui.designSystem", "x.ui.stateManagement", "x.ui.components", "x.ui.dataSources", "x.ui.urlState", "x.ui.realtime"]
        - title: "UX"
          fields: ["x.ui.emptyStates", "x.ui.errorRecovery", "x.ui.permissions", "x.ui.responsive", "x.ui.accessibility"]
        - title: "Documentation"
          fields: ["x.docs.description", "x.docs.edgeCases", "x.docs.notes"]
    interaction:
      title: "Interaction"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "tags"]
        - title: "Action"
          fields: ["x.interaction.action", "x.interaction.element", "x.interaction.trigger", "x.interaction.debounce"]
        - title: "Validation & Confirmation"
          fields: ["x.interaction.validation", "x.interaction.confirmation"]
        - title: "Behavior"
          fields: ["x.interaction.successBehavior", "x.interaction.errorBehavior", "x.interaction.loading", "x.interaction.optimisticUpdate"]
        - title: "Tracking"
          fields: ["x.interaction.analytics"]
        - title: "Documentation"
          fields: ["x.docs.description", "x.docs.edgeCases"]
    component:
      title: "Service"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "type", "tags"]
        - title: "Service"
          fields: ["x.service.language", "x.service.framework", "x.service.port", "x.service.healthCheck", "x.service.entrypoint", "x.service.dependencies"]
        - title: "Runtime"
          fields: ["x.service.auth", "x.service.middleware", "x.service.responseFormat", "x.service.errorHandling", "x.service.logging", "x.service.envVars", "x.service.gracefulShutdown"]
        - title: "Multi-Tenancy"
          fields: ["x.tenant.isolation", "x.tenant.strategy"]
        - title: "Security"
          fields: ["x.security.dataClassification"]
        - title: "Documentation"
          fields: ["x.docs.description", "x.docs.edgeCases", "x.docs.testingStrategy", "x.docs.constraints", "x.docs.notes", "x.docs.adr"]
    interface:
      title: "API Endpoint"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "type"]
        - title: "Endpoint"
          fields: ["x.api.method", "x.api.path", "x.api.auth", "x.api.permissions", "x.api.rateLimit", "x.api.idempotency"]
        - title: "Request"
          fields: ["x.api.requestBody", "x.api.queryParams", "x.api.validation"]
        - title: "Response"
          fields: ["x.api.responseBody", "x.api.errorResponses", "x.api.pagination", "x.api.caching"]
        - title: "Examples"
          fields: ["x.api.examples"]
        - title: "Side Effects"
          fields: ["x.api.sideEffects"]
        - title: "Security"
          fields: ["x.security.dataClassification"]
        - title: "Documentation"
          fields: ["x.docs.description", "x.docs.edgeCases"]
    datastore:
      title: "Datastore"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "type"]
        - title: "Database"
          fields: ["x.db.engine", "x.db.version", "x.db.orm", "x.db.schema", "x.db.tables", "x.db.indexes", "x.db.accessPatterns", "x.db.connectionPool", "x.db.migrations"]
        - title: "Cache"
          fields: ["x.cache.strategy", "x.cache.ttl", "x.cache.eviction", "x.cache.keyPattern"]
        - title: "Data Lifecycle"
          fields: ["x.db.retention", "x.db.seedData"]
        - title: "Multi-Tenancy"
          fields: ["x.tenant.isolation", "x.tenant.strategy"]
        - title: "Security"
          fields: ["x.security.dataClassification", "x.security.encryptionAtRest"]
        - title: "Documentation"
          fields: ["x.docs.description", "x.docs.edgeCases", "x.docs.constraints", "x.docs.notes"]
    queue:
      title: "Message Queue"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "type"]
        - title: "Queue"
          fields: ["x.queue.type", "x.queue.dlq", "x.queue.maxRetries", "x.queue.visibilityTimeout"]
        - title: "Messages"
          fields: ["x.queue.messageSchema", "x.queue.idempotency"]
        - title: "Documentation"
          fields: ["x.docs.description", "x.docs.edgeCases"]
    container:
      title: "Container"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "type", "tags"]
        - title: "Docker"
          fields: ["x.docker.image", "x.docker.port", "x.docker.env", "x.docker.healthCheck", "x.docker.resources"]
        - title: "ECS"
          fields: ["x.ecs.cluster", "x.ecs.service", "x.ecs.launchType"]
        - title: "Documentation"
          fields: ["x.docs.description"]
    cdn:
      title: "CDN"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "type"]
        - title: "AWS"
          fields: ["x.aws.service", "x.aws.region"]
        - title: "Documentation"
          fields: ["x.docs.description"]
    code:
      title: "Code"
      sections:
        - title: "Identity"
          fields: ["id", "name", "kind", "layer", "type", "tags"]
        - title: "Documentation"
          fields: ["x.docs.description", "x.docs.testingStrategy", "x.docs.notes"]
  edgesByKind:
    triggers:
      title: "Trigger"
      sections:
        - title: "Core"
          fields: ["kind", "from", "to", "layer", "type"]
        - title: "Connection"
          fields: ["x.protocol", "x.auth.mechanism"]
        - title: "HTTP"
          fields: ["x.http.method", "x.http.path", "x.http.contentType"]
        - title: "Payload"
          fields: ["x.payload.format", "x.payload.fields", "x.response.schema", "x.response.errors", "x.data.transform"]
        - title: "Reliability"
          fields: ["x.retry.timeout"]
        - title: "Security"
          fields: ["x.security.encryptionInTransit", "x.security.dataClassification"]
    calls:
      title: "Service Call"
      sections:
        - title: "Core"
          fields: ["kind", "from", "to", "layer", "type"]
        - title: "Connection"
          fields: ["x.protocol", "x.auth.mechanism", "x.auth.scopes"]
        - title: "HTTP"
          fields: ["x.http.method", "x.http.path", "x.http.contentType"]
        - title: "Payload"
          fields: ["x.payload.format", "x.payload.schema", "x.payload.maxSize", "x.response.schema", "x.response.errors", "x.data.transform"]
        - title: "Reliability"
          fields: ["x.retry.maxRetries", "x.retry.backoff", "x.retry.timeout", "x.retry.circuitBreaker", "x.retry.dlq"]
        - title: "Security"
          fields: ["x.security.encryptionInTransit", "x.security.dataClassification"]
        - title: "Network"
          fields: ["x.net.crossesBoundary"]
    reads:
      title: "Read"
      sections:
        - title: "Core"
          fields: ["kind", "from", "to", "layer", "type"]
        - title: "Connection"
          fields: ["x.protocol", "x.auth.mechanism"]
        - title: "Payload"
          fields: ["x.payload.fields", "x.response.schema", "x.data.transform"]
        - title: "Reliability"
          fields: ["x.retry.timeout"]
        - title: "Security"
          fields: ["x.security.dataClassification"]
    writes:
      title: "Write"
      sections:
        - title: "Core"
          fields: ["kind", "from", "to", "layer", "type"]
        - title: "Connection"
          fields: ["x.protocol", "x.auth.mechanism"]
        - title: "Payload"
          fields: ["x.payload.format", "x.payload.fields", "x.data.transform"]
        - title: "Reliability"
          fields: ["x.retry.timeout"]
        - title: "Security"
          fields: ["x.security.dataClassification"]
    publishes:
      title: "Publish"
      sections:
        - title: "Core"
          fields: ["kind", "from", "to", "layer", "type"]
        - title: "Payload"
          fields: ["x.payload.format", "x.payload.schema", "x.payload.maxSize"]
        - title: "Reliability"
          fields: ["x.retry.maxRetries", "x.retry.backoff", "x.retry.dlq"]
    routes:
      title: "Route"
      sections:
        - title: "Core"
          fields: ["kind", "from", "to", "layer", "type"]
        - title: "Connection"
          fields: ["x.protocol", "x.auth.mechanism"]
        - title: "HTTP"
          fields: ["x.http.path"]
        - title: "Reliability"
          fields: ["x.retry.timeout"]
        - title: "Network"
          fields: ["x.net.crossesBoundary"]

aiPrompt: |
  This schema describes a multi-tenant SaaS web application. Follow these conventions:

  **Architecture style**: Microservices running on AWS (ECS Fargate), fronted by an SPA served via CloudFront.

  **Naming conventions**:
  - Node IDs: \`kind.descriptive_name\` (e.g. \`component.form_service\`, \`interface.create_form\`, \`datastore.main_db\`)
  - UI screens use \`ui.screen_name\`, interactions use \`interaction.action_name\`
  - API endpoints should have both the interface node AND the implementing component

  **Layers** map to abstraction levels: product (actors, screens, interactions) → ui → logical (services) → api (endpoints) → runtime (containers, CDN, boundaries) → aws → data → code → ops.

  **Required detail for implementation**:
  - Every \`component\` node MUST have \`x.service.language\`, \`x.service.framework\`, and \`x.docs.description\` populated
  - Every \`interface\` node MUST have \`x.api.method\`, \`x.api.path\`, \`x.api.requestBody\`, \`x.api.responseBody\`, and \`x.api.examples\` populated
  - Every \`datastore\` node MUST have \`x.db.engine\`, \`x.db.schema\`, and \`x.db.tables\` populated
  - Every transport edge (calls, triggers, routes, reads, writes) MUST have \`x.protocol\` set
  - UI screens should have \`x.ui.route\`, \`x.ui.pageType\`, and \`x.ui.components\`
  - Interactions should have \`x.interaction.action\`, \`x.interaction.trigger\`, \`x.interaction.successBehavior\`, and \`x.interaction.errorBehavior\`

  **Multi-tenancy**: This is a multi-tenant system. All services and datastores should address tenant isolation. Use \`x.tenant.isolation\` and \`x.tenant.strategy\` fields.

  **Security**: Classify data on every component and datastore with \`x.security.dataClassification\`. Edges crossing trust boundaries need \`x.auth.mechanism\` and \`x.security.encryptionInTransit\`.

  **Think end-to-end**: When adding a feature, trace the full path: actor → UI screen → interaction → API endpoint → service → datastore. Include ALL edges. A complete feature always touches at least 4-5 layers.
`;
