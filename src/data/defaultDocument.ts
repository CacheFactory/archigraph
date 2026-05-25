export const DEFAULT_YAML = `\
archigraph: "0.3"

meta:
  system: "FormForge Platform"
  description: "Multi-tenant online form builder SaaS. Users create forms in a React drag-drop editor, publish them, and embed on websites to collect submissions. Runs on AWS with Docker containers."
  environment: ["prod"]
  tags: ["formforge", "saas", "forms", "multi-tenant", "aws"]
  owners:
    - id: team.platform
      name: "Platform Team"
      contact: "#platform-oncall"
    - id: team.product
      name: "Product Team"
      contact: "#product-oncall"
    - id: team.embed
      name: "Embed Team"
      contact: "#embed-oncall"

profile:
  version: "2026.02"
  customer: "formforge"
  description: "FormForge platform profile: multi-tenant form builder with AWS infrastructure."

  layers:
    product: { label: "Product", order: 10, ui: { color: "#4CAF50" } }
    ui: { label: "UI", order: 15, ui: { color: "#2196F3" } }
    logical: { label: "Logical", order: 20, ui: { color: "#9C27B0" } }
    api: { label: "API", order: 25, ui: { color: "#FF9800" } }
    runtime: { label: "Runtime", order: 30, ui: { color: "#673AB7" } }
    aws: { label: "AWS", order: 40, ui: { color: "#FF5722" } }
    data: { label: "Data", order: 50, ui: { color: "#795548" } }
    code: { label: "Code", order: 60, ui: { color: "#00BCD4" } }
    ops: { label: "Ops", order: 70, ui: { color: "#FF9800" } }

  nodeKinds:
    actor: { label: "Actor", ui: { shape: "ellipse", color: "#4CAF50" } }
    ui: { label: "UI Screen", recursive: true, ui: { shape: "round-rectangle", color: "#2196F3" } }
    interaction: { label: "Interaction", ui: { shape: "barrel", color: "#26C6DA" } }
    component: { label: "Service", ui: { shape: "ellipse", color: "#9C27B0", supportsPromptGeneration: true } }
    interface: { label: "API Endpoint", ui: { shape: "diamond", color: "#FF9800" } }
    datastore: { label: "Datastore", ui: { shape: "hexagon", color: "#795548" } }
    queue: { label: "Message Queue", ui: { shape: "barrel", color: "#E91E63" } }
    container: { label: "Container", ui: { shape: "round-rectangle", color: "#F44336" } }
    cdn: { label: "CDN", ui: { shape: "round-tag", color: "#03A9F4" } }
    boundary: { label: "Boundary", ui: { shape: "rectangle", color: "#607D8B" } }
    artifact: { label: "Artifact", ui: { shape: "round-tag", color: "#E91E63" } }
    code: { label: "Code", ui: { shape: "round-rectangle", color: "#00BCD4" } }

  edgeKinds:
    uses: { label: "Uses", ui: { color: "#4CAF50" } }
    navigates: { label: "Navigates", ui: { color: "#03A9F4" } }
    triggers: { label: "Triggers", ui: { color: "#FF9800" } }
    calls: { label: "Calls", ui: { color: "#2196F3" } }
    routes: { label: "Routes", ui: { color: "#2196F3" } }
    serves: { label: "Serves", ui: { color: "#9C27B0" } }
    reads: { label: "Reads", ui: { color: "#8BC34A" } }
    writes: { label: "Writes", ui: { color: "#F44336" } }
    publishes: { label: "Publishes", ui: { color: "#E91E63" } }
    subscribes: { label: "Subscribes", ui: { color: "#AB47BC" } }
    authenticates: { label: "Authenticates", ui: { color: "#009688" } }
    authorizes: { label: "Authorizes", ui: { color: "#FF5722" } }
    implements: { label: "Implements", ui: { color: "#3F51B5" } }
    contains: { label: "Contains", ui: { color: "#9E9E9E" } }
    references: { label: "References", ui: { color: "#00BCD4" } }
    deploys: { label: "Deploys", ui: { color: "#FFC107" } }
    caches: { label: "Caches", ui: { color: "#CDDC39" } }
    emits: { label: "Emits", ui: { color: "#E91E63" } }

# ═══════════════════════════════
# NODES
# ═══════════════════════════════
nodes:
  # ── Product Layer: Actors ──
  - id: actor.form-creator
    uuid: "c2q9tfsz"
    kind: actor
    layer: product
    name: "Form Creator"
    tags: ["persona", "saas-user"]
    owners: [team.product]
    x:
      docs:
        description: "SaaS customer who signs up, creates workspaces, designs forms with the drag-drop editor, publishes them, and reviews submissions. Pays via Stripe subscription."

  - id: actor.form-responder
    uuid: "E6j6Zrvg"
    kind: actor
    layer: product
    name: "Form Responder"
    tags: ["persona", "end-user"]
    x:
      docs:
        description: "Anonymous or identified end user who encounters an embedded form on a third-party website, fills it out, and submits responses. Never interacts with the FormForge dashboard."

  - id: actor.admin
    uuid: "sD8SHXrg"
    kind: actor
    layer: product
    name: "Platform Admin"
    tags: ["persona", "internal"]
    owners: [team.platform]
    x:
      docs:
        description: "Internal operations staff who manage tenants, monitor system health, handle billing disputes, and perform maintenance."

  # ── UI Layer: App Shell & Screens ──
  - id: ui.app-shell
    uuid: "qgmdXWSy"
    kind: ui
    layer: ui
    name: "App Shell"
    tags: ["shell", "layout"]
    owners: [team.product]
    x:
      ui:
        route: "/"
        pageType: "dashboard"
        stateManagement: "React Router v6, Zustand auth store, React Query provider"
        components: "AppShell, TopNav, SideNav, AuthGuard, TenantProvider, ToastProvider, ErrorBoundary"
        dataSources: "GET /api/auth/refresh (on mount for token refresh)"
      docs:
        description: "Root React SPA shell. Wraps all screens with layout (top nav, side nav), auth guard (redirect to login if unauthenticated), tenant context provider, toast notifications, and global error boundary. Uses React Router for client-side routing."

  - id: ui.login
    uuid: "jfa27Yxr"
    kind: ui
    layer: ui
    name: "Login / Signup"
    tags: ["auth"]
    owners: [team.product]
    x:
      ui:
        route: "/login"
        pageType: "auth"
        stateManagement: "React Hook Form + Zustand auth store"
        components: "EmailInput, PasswordInput, GoogleOAuth button, SignupLink"
        dataSources: "POST /api/auth/login, POST /api/auth/signup"
      docs:
        description: "Authentication screen with email/password and Google OAuth. Redirects to dashboard on success. Shows inline validation errors."

  - id: ui.dashboard
    uuid: "u2qeZk2Z"
    kind: ui
    layer: ui
    name: "Dashboard"
    tags: ["home", "workspace"]
    owners: [team.product]
    x:
      ui:
        route: "/dashboard"
        pageType: "dashboard"
        stateManagement: "React Query for forms list, Zustand for workspace selection"
        components: "WorkspaceSwitcher, FormCardGrid, CreateFormButton, SearchBar, UsageStats"
        dataSources: "GET /api/forms (filtered by workspace)"
      docs:
        description: "Main landing page after login. Shows workspace selector, recent forms grid with status badges (draft/published), submission counts, and quick-create button."

  - id: ui.form-editor
    uuid: "a5t95iFy"
    kind: ui
    layer: ui
    name: "Form Editor"
    tags: ["editor", "builder"]
    owners: [team.product]
    x:
      ui:
        route: "/forms/:id/edit"
        pageType: "editor"
        stateManagement: "Zustand form store with undo/redo history, React DnD for drag-drop"
        components: "QuestionPalette, DragDropCanvas, QuestionSettingsPanel, FormSettingsDrawer, LivePreview, PublishButton"
        dataSources: "GET /api/forms/:id, PUT /api/forms/:id, POST /api/forms/:id/publish"
      docs:
        description: "Core product screen. Three-panel layout: left question palette, center drag-drop canvas, right settings panel. Supports question types: short text, long text, multiple choice, checkbox, dropdown, rating, date, file upload, email, number, phone. Live preview updates in real-time."

  - id: ui.form-preview
    uuid: "NwftPXqy"
    kind: ui
    layer: ui
    name: "Form Preview"
    tags: ["preview"]
    owners: [team.product]
    x:
      ui:
        route: "/forms/:id/preview"
        pageType: "form"
        stateManagement: "Local component state"
        components: "FormRenderer (shared with embed SDK), ThemeSwitcher"
        dataSources: "GET /api/forms/:id"
      docs:
        description: "Full-screen preview of the published form, exactly as respondents will see it. Supports theme customization preview."

  - id: ui.submissions
    uuid: "hCFJIOa3"
    kind: ui
    layer: ui
    name: "Submissions List"
    tags: ["submissions", "data"]
    owners: [team.product]
    x:
      ui:
        route: "/forms/:id/submissions"
        pageType: "list"
        stateManagement: "React Query with cursor pagination"
        components: "SubmissionsTable, FilterBar, ExportButton, DateRangePicker"
        dataSources: "GET /api/forms/:formId/submissions"
      docs:
        description: "Table view of all submissions for a form. Supports filtering by date range, search across responses, cursor-based pagination, and CSV/JSON export."

  - id: ui.submission-detail
    uuid: "J86YJF8G"
    kind: ui
    layer: ui
    name: "Submission Detail"
    tags: ["submissions", "detail"]
    owners: [team.product]
    x:
      ui:
        route: "/submissions/:id"
        pageType: "detail"
        stateManagement: "React Query"
        components: "ResponseCards, FilePreview, MetadataPanel, DeleteButton"
        dataSources: "GET /api/submissions/:id"
      docs:
        description: "Individual submission view showing each question and its answer, file attachments, submission metadata (timestamp, IP, user agent)."

  - id: ui.integrations
    uuid: "AjvRvxhr"
    kind: ui
    layer: ui
    name: "Integrations & Webhooks"
    tags: ["integrations", "webhooks"]
    owners: [team.product]
    x:
      ui:
        route: "/forms/:id/integrations"
        pageType: "settings"
        stateManagement: "React Query"
        components: "WebhookList, AddWebhookForm, IntegrationCards, TestWebhookButton"
        dataSources: "GET /api/webhooks, POST /api/webhooks"
      docs:
        description: "Configure webhook endpoints for form submissions. Test webhook delivery. Future: Zapier, Slack, Google Sheets integrations."

  - id: ui.settings
    uuid: "CdrYSfy0"
    kind: ui
    layer: ui
    name: "Settings"
    tags: ["settings", "account"]
    owners: [team.product]
    x:
      ui:
        route: "/settings"
        pageType: "settings"
        stateManagement: "React Query + React Hook Form"
        components: "ProfileForm, TeamMembers, BillingSection, APIKeysPanel, DangerZone"
        dataSources: "GET /api/auth/me, POST /api/billing/checkout"
      docs:
        description: "Account settings: profile, team management, billing/subscription, API keys, and danger zone (delete account)."

  - id: ui.embed
    uuid: "v0439gj9"
    kind: ui
    layer: ui
    name: "Embed Code"
    tags: ["embed", "share"]
    owners: [team.embed]
    x:
      ui:
        route: "/forms/:id/share"
        pageType: "detail"
        stateManagement: "Local state"
        components: "EmbedCodeSnippet, CopyButton, EmbedPreview, ShareLinkGenerator"
        dataSources: "GET /api/forms/:id (for published URL)"
      docs:
        description: "Shows embed code snippets (inline, popup, full-page), direct share link, and QR code. User copies HTML snippet and pastes into their website."

  # ── Logical Layer: Services ──
  - id: svc.auth
    uuid: "7Z2O1AXw"
    kind: component
    layer: logical
    type: service
    name: "Auth Service"
    tags: ["auth", "jwt"]
    owners: [team.platform]
    x:
      service:
        language: "TypeScript"
        framework: "Express.js"
        port: 3001
        healthCheck: "/health"
      tenant:
        isolation: "shared"
        strategy: "JWT contains tenantId claim. All auth endpoints are tenant-aware via middleware."
      security: { dataClassification: "pii" }
      docs:
        description: "Handles signup, login (email+password, Google OAuth), JWT issuance/refresh, password reset, and session management. Issues short-lived access tokens (15min) and long-lived refresh tokens (7d) stored in Redis."

  - id: svc.form
    uuid: "hZANjWbT"
    kind: component
    layer: logical
    type: service
    name: "Form Service"
    tags: ["forms", "crud"]
    owners: [team.product]
    x:
      service:
        language: "TypeScript"
        framework: "Express.js"
        port: 3002
        healthCheck: "/health"
      tenant:
        isolation: "row-level"
        strategy: "All queries include tenant_id WHERE clause. Forms table has composite index (tenant_id, id)."
      security: { dataClassification: "internal" }
      docs:
        description: "CRUD for forms, questions, and form settings. Manages form versioning (draft vs published). On publish, snapshots current form definition and increments version. Validates form structure before publish."

  - id: svc.submission
    uuid: "mT1z0Fed"
    kind: component
    layer: logical
    type: service
    name: "Submission Service"
    tags: ["submissions", "collection"]
    owners: [team.product]
    x:
      service:
        language: "TypeScript"
        framework: "Express.js"
        port: 3003
        healthCheck: "/health"
      tenant:
        isolation: "row-level"
        strategy: "Submissions are scoped to form_id which is scoped to tenant_id. Read queries join through forms table."
      security: { dataClassification: "pii" }
      docs:
        description: "Collects form submissions from the public embed endpoint. Validates responses against published form schema. Stores submissions in PostgreSQL. Triggers webhook delivery and analytics events via SQS. Supports CSV/JSON export via async worker."

  - id: svc.embed
    uuid: "e3VcRQfR"
    kind: component
    layer: logical
    type: service
    name: "Embed Service"
    tags: ["embed", "public"]
    owners: [team.embed]
    x:
      service:
        language: "TypeScript"
        framework: "Express.js"
        port: 3004
        healthCheck: "/health"
      tenant:
        isolation: "shared"
        strategy: "Serves form definitions by formId. No tenant context needed for public endpoints."
      security: { dataClassification: "internal" }
      docs:
        description: "Serves published form definitions for the embed SDK. Public-facing, no auth required. Returns form JSON with theme, questions, and validation rules. Responses cached in Redis and CDN (5min TTL)."

  - id: svc.file
    uuid: "4TNM2bl2"
    kind: component
    layer: logical
    type: service
    name: "File Service"
    tags: ["files", "uploads"]
    owners: [team.platform]
    x:
      service:
        language: "TypeScript"
        framework: "Express.js"
        port: 3005
        healthCheck: "/health"
      tenant:
        isolation: "row-level"
        strategy: "S3 keys prefixed with tenant_id. Presigned URLs scoped to tenant prefix."
      security: { dataClassification: "pii" }
      docs:
        description: "Handles file uploads from form submissions (images, PDFs, documents). Generates presigned S3 upload URLs. Validates file types and sizes. Max 10MB per file, 50MB per submission."

  - id: svc.notification
    uuid: "cr3kH5mK"
    kind: component
    layer: logical
    type: service
    name: "Notification Service"
    tags: ["webhooks", "email"]
    owners: [team.platform]
    x:
      service:
        language: "TypeScript"
        framework: "Express.js"
        port: 3006
        healthCheck: "/health"
      tenant:
        isolation: "shared"
        strategy: "Webhook configs are tenant-scoped. Delivery attempts logged per tenant."
      security: { dataClassification: "pii" }
      docs:
        description: "Delivers webhook notifications on form submission. Retries with exponential backoff (3 attempts). Sends email notifications to form creators. Processes messages from SQS webhook queue."

  - id: svc.billing
    uuid: "dcFtGp8k"
    kind: component
    layer: logical
    type: service
    name: "Billing Service"
    tags: ["billing", "stripe"]
    owners: [team.platform]
    x:
      service:
        language: "TypeScript"
        framework: "Express.js"
        port: 3007
        healthCheck: "/health"
      tenant:
        isolation: "row-level"
        strategy: "Stripe customer_id mapped to tenant_id. Usage metering per tenant."
      security: { dataClassification: "pci" }
      docs:
        description: "Manages Stripe subscriptions, checkout sessions, and usage metering. Plans: Free (100 submissions/mo, 3 forms), Pro ($29/mo, unlimited forms, 10k submissions), Business ($99/mo, team, API access, white-label)."

  - id: svc.analytics
    uuid: "EbK4mVcP"
    kind: component
    layer: logical
    type: service
    name: "Analytics Service"
    tags: ["analytics", "metrics"]
    owners: [team.product]
    x:
      service:
        language: "TypeScript"
        framework: "Express.js"
        port: 3008
        healthCheck: "/health"
      tenant:
        isolation: "row-level"
        strategy: "Analytics events tagged with tenant_id and form_id."
      security: { dataClassification: "internal" }
      docs:
        description: "Tracks form views, starts, completions, and drop-off rates. Aggregates per-question analytics. Serves analytics data to the dashboard."

  - id: svc.worker
    uuid: "USZ7r84h"
    kind: component
    layer: logical
    type: service
    name: "Worker Service"
    tags: ["async", "background"]
    owners: [team.platform]
    x:
      service:
        language: "TypeScript"
        framework: "Express.js"
        port: 3009
        healthCheck: "/health"
      tenant:
        isolation: "shared"
        strategy: "Workers process tenant-scoped jobs from SQS."
      security: { dataClassification: "pii" }
      docs:
        description: "Processes async jobs: webhook delivery, CSV/JSON exports, analytics aggregation, file cleanup. Consumes from SQS queues with DLQ for failed messages."

  # ── API Layer: Endpoints ──
  - id: api.auth.signup
    uuid: "vWLQqDdq"
    kind: interface
    layer: api
    type: rest_api
    name: "POST /api/auth/signup"
    x:
      api:
        method: "POST"
        path: "/api/auth/signup"
        auth: "none"
        requestBody: '{ email: string, password: string, name: string }'
        responseBody: '{ accessToken: string, refreshToken: string, user: User }'
      security: { dataClassification: "pii" }
      docs:
        description: "Creates new user and tenant. Hashes password with bcrypt. Returns JWT tokens."

  - id: api.auth.login
    uuid: "dzsLAUIN"
    kind: interface
    layer: api
    type: rest_api
    name: "POST /api/auth/login"
    x:
      api:
        method: "POST"
        path: "/api/auth/login"
        auth: "none"
        requestBody: '{ email: string, password: string }'
        responseBody: '{ accessToken: string, refreshToken: string, user: User }'
      security: { dataClassification: "pii" }
      docs:
        description: "Validates credentials, returns JWT access token (15min) and refresh token (7d)."

  - id: api.auth.refresh
    uuid: "GlTsfmit"
    kind: interface
    layer: api
    type: rest_api
    name: "POST /api/auth/refresh"
    x:
      api:
        method: "POST"
        path: "/api/auth/refresh"
        auth: "jwt"
        requestBody: '{ refreshToken: string }'
        responseBody: '{ accessToken: string }'
      security: { dataClassification: "internal" }
      docs:
        description: "Validates refresh token from Redis, issues new access token."

  - id: api.forms.list
    uuid: "61F4gQkX"
    kind: interface
    layer: api
    type: rest_api
    name: "GET /api/forms"
    x:
      api:
        method: "GET"
        path: "/api/forms"
        auth: "jwt"
        responseBody: '{ forms: Form[], cursor?: string }'
      security: { dataClassification: "internal" }
      docs:
        description: "Lists forms for current tenant. Supports cursor pagination, search by title, filter by status (draft/published)."

  - id: api.forms.create
    uuid: "CBA3hIx7"
    kind: interface
    layer: api
    type: rest_api
    name: "POST /api/forms"
    x:
      api:
        method: "POST"
        path: "/api/forms"
        auth: "jwt"
        requestBody: '{ title: string, description?: string }'
        responseBody: '{ form: Form }'
      security: { dataClassification: "internal" }
      docs:
        description: "Creates a new empty form with default theme. Enforces plan limits (Free: 3 forms max)."

  - id: api.forms.get
    uuid: "Xv5Kr54r"
    kind: interface
    layer: api
    type: rest_api
    name: "GET /api/forms/{id}"
    x:
      api:
        method: "GET"
        path: "/api/forms/{id}"
        auth: "jwt"
        responseBody: '{ form: Form, questions: Question[], theme: Theme, settings: FormSettings }'
      security: { dataClassification: "internal" }
      docs:
        description: "Returns full form definition with all questions, theme config, and settings."

  - id: api.forms.update
    uuid: "0TD6UfAC"
    kind: interface
    layer: api
    type: rest_api
    name: "PUT /api/forms/{id}"
    x:
      api:
        method: "PUT"
        path: "/api/forms/{id}"
        auth: "jwt"
        requestBody: '{ title?: string, questions?: Question[], theme?: Theme, settings?: FormSettings }'
        responseBody: '{ form: Form }'
      security: { dataClassification: "internal" }
      docs:
        description: "Updates form definition. Accepts partial updates. Validates question structure."

  - id: api.forms.publish
    uuid: "nAh01ZIp"
    kind: interface
    layer: api
    type: rest_api
    name: "POST /api/forms/{id}/publish"
    x:
      api:
        method: "POST"
        path: "/api/forms/{id}/publish"
        auth: "jwt"
        responseBody: '{ form: Form, publishedVersion: number, embedUrl: string }'
      security: { dataClassification: "internal" }
      docs:
        description: "Validates form (min 1 question, all required fields present), snapshots form definition, increments version, invalidates CDN cache, returns embed URL."

  - id: api.forms.embed
    uuid: "6SFSP5zO"
    kind: interface
    layer: api
    type: rest_api
    name: "GET /api/embed/{formId}"
    x:
      api:
        method: "GET"
        path: "/api/embed/{formId}"
        auth: "none"
        responseBody: '{ form: PublishedForm, theme: Theme, questions: Question[] }'
      security: { dataClassification: "none" }
      docs:
        description: "Public endpoint. Returns the published form definition for the embed SDK to render. Cached at CDN layer (5min TTL)."

  - id: api.submissions.create
    uuid: "J5SjY0sG"
    kind: interface
    layer: api
    type: rest_api
    name: "POST /api/submit/{formId}"
    x:
      api:
        method: "POST"
        path: "/api/submit/{formId}"
        auth: "none"
        requestBody: '{ responses: Record<questionId, answer>, metadata?: { referrer?: string } }'
        responseBody: '{ submissionId: string, message: "Thank you" }'
      security: { dataClassification: "pii" }
      docs:
        description: "Public endpoint for form submission collection. Validates responses against published form schema (required fields, types, choice validation)."

  - id: api.submissions.list
    uuid: "zNq81kXi"
    kind: interface
    layer: api
    type: rest_api
    name: "GET /api/forms/{formId}/submissions"
    x:
      api:
        method: "GET"
        path: "/api/forms/{formId}/submissions"
        auth: "jwt"
        responseBody: '{ submissions: Submission[], cursor?: string, total: number }'
      security: { dataClassification: "pii" }
      docs:
        description: "Lists submissions for a form with cursor pagination. Supports date range filter and response text search."

  - id: api.submissions.get
    uuid: "kNSIFnUR"
    kind: interface
    layer: api
    type: rest_api
    name: "GET /api/submissions/{id}"
    x:
      api:
        method: "GET"
        path: "/api/submissions/{id}"
        auth: "jwt"
        responseBody: '{ submission: Submission, form: Form, files: FileRef[] }'
      security: { dataClassification: "pii" }
      docs:
        description: "Returns individual submission with all responses, file references, and metadata."

  - id: api.submissions.export
    uuid: "cUTVJd9r"
    kind: interface
    layer: api
    type: rest_api
    name: "POST /api/forms/{formId}/submissions/export"
    x:
      api:
        method: "POST"
        path: "/api/forms/{formId}/submissions/export"
        auth: "jwt"
        requestBody: '{ format: "csv" | "json", dateRange?: { from: string, to: string } }'
        responseBody: '{ exportId: string, status: "processing" }'
      security: { dataClassification: "pii" }
      docs:
        description: "Initiates async export job via SQS. Returns export ID for polling. Export file delivered via presigned S3 URL."

  - id: api.files.upload
    uuid: "so2HHw4X"
    kind: interface
    layer: api
    type: rest_api
    name: "POST /api/files/upload"
    x:
      api:
        method: "POST"
        path: "/api/files/upload"
        auth: "jwt"
        requestBody: '{ fileName: string, contentType: string, formId: string }'
        responseBody: '{ uploadUrl: string, fileId: string }'
      security: { dataClassification: "pii" }
      docs:
        description: "Returns a presigned S3 URL for direct browser upload. Max 10MB per file. Validates content type against allowed list."

  - id: api.webhooks.manage
    uuid: "kmZu9076"
    kind: interface
    layer: api
    type: rest_api
    name: "POST /api/webhooks"
    x:
      api:
        method: "POST"
        path: "/api/webhooks"
        auth: "jwt"
        requestBody: '{ formId: string, url: string, events: string[], secret?: string }'
        responseBody: '{ webhook: Webhook }'
      security: { dataClassification: "internal" }
      docs:
        description: "Creates or updates webhook configuration. Supports events: submission.created, form.published. Optional HMAC secret for payload signing."

  - id: api.billing.checkout
    uuid: "jdkwMpdS"
    kind: interface
    layer: api
    type: rest_api
    name: "POST /api/billing/checkout"
    x:
      api:
        method: "POST"
        path: "/api/billing/checkout"
        auth: "jwt"
        requestBody: '{ planId: "pro" | "business" }'
        responseBody: '{ checkoutUrl: string }'
      security: { dataClassification: "pci" }
      docs:
        description: "Creates a Stripe Checkout session and returns the URL for redirect. On success, Stripe webhook updates tenant plan."

  # ── Runtime Layer: Containers & Boundaries ──
  - id: container.frontend
    uuid: "BDLDK7xz"
    kind: container
    layer: runtime
    type: docker
    name: "Frontend Container"
    tags: ["react", "nginx"]
    owners: [team.product]
    x:
      docker:
        image: "formforge/web:latest"
        port: "80"
        healthCheck: "curl -f http://localhost:80/health"
      ecs:
        cluster: "formforge-prod"
        service: "frontend"
        launchType: "FARGATE"
      docs:
        description: "Nginx container serving the React SPA build artifacts. Client-side routing handled by nginx fallback to index.html."

  - id: container.api-gateway
    uuid: "A47R70Bb"
    kind: container
    layer: runtime
    type: docker
    name: "API Gateway Container"
    tags: ["express", "gateway"]
    owners: [team.platform]
    x:
      docker:
        image: "formforge/api-gateway:latest"
        port: "3000"
        env: "NODE_ENV=production, JWT_SECRET=ssm, DATABASE_URL=ssm, REDIS_URL=ssm"
        healthCheck: "curl -f http://localhost:3000/health"
      ecs:
        cluster: "formforge-prod"
        service: "api-gateway"
        launchType: "FARGATE"
      docs:
        description: "Express.js API gateway. Handles JWT validation, request routing to internal services. Single entry point for all API traffic. Also hosts auth, billing, file, and analytics endpoints directly."

  - id: container.form-svc
    uuid: "4lypEt0S"
    kind: container
    layer: runtime
    type: docker
    name: "Form Service Container"
    tags: ["express"]
    owners: [team.product]
    x:
      docker:
        image: "formforge/form-service:latest"
        port: "3002"
        healthCheck: "curl -f http://localhost:3002/health"
      ecs:
        cluster: "formforge-prod"
        service: "form-service"
        launchType: "FARGATE"

  - id: container.submission-svc
    uuid: "1uEe6ucZ"
    kind: container
    layer: runtime
    type: docker
    name: "Submission Service Container"
    tags: ["express"]
    owners: [team.product]
    x:
      docker:
        image: "formforge/submission-service:latest"
        port: "3003"
        healthCheck: "curl -f http://localhost:3003/health"
      ecs:
        cluster: "formforge-prod"
        service: "submission-service"
        launchType: "FARGATE"

  - id: container.embed-svc
    uuid: "yk0kgNCo"
    kind: container
    layer: runtime
    type: docker
    name: "Embed Service Container"
    tags: ["express", "public"]
    owners: [team.embed]
    x:
      docker:
        image: "formforge/embed-service:latest"
        port: "3004"
        healthCheck: "curl -f http://localhost:3004/health"
      ecs:
        cluster: "formforge-prod"
        service: "embed-service"
        launchType: "FARGATE"

  - id: container.worker
    uuid: "jQJO14E1"
    kind: container
    layer: runtime
    type: docker
    name: "Worker Container"
    tags: ["async", "sqs"]
    owners: [team.platform]
    x:
      docker:
        image: "formforge/worker:latest"
        port: "3009"
        healthCheck: "curl -f http://localhost:3009/health"
      ecs:
        cluster: "formforge-prod"
        service: "worker"
        launchType: "FARGATE"

  - id: boundary.public
    uuid: "IuM2rhmL"
    kind: boundary
    layer: runtime
    type: trust_zone
    name: "Public Internet"
    x:
      docs:
        description: "Public-facing boundary. CDN, ALB, and embed endpoints are accessible from the internet."

  - id: boundary.vpc
    uuid: "HV4oGwwA"
    kind: boundary
    layer: runtime
    type: trust_zone
    name: "VPC / Private Network"
    x:
      docs:
        description: "AWS VPC with private subnets. All internal services, databases, and caches are only reachable within the VPC."

  # ── AWS Layer: Infrastructure ──
  - id: aws.alb
    uuid: "g92wxE23"
    kind: cdn
    layer: aws
    type: alb
    name: "Application Load Balancer"
    owners: [team.platform]
    x:
      aws:
        service: "alb"
        region: "us-east-1"
      docs:
        description: "ALB with path-based routing. /api/* -> API Gateway containers, /* -> Frontend containers. TLS termination with ACM certificate."

  - id: aws.ecs-cluster
    uuid: "PejKgjJM"
    kind: container
    layer: aws
    type: ecs_fargate
    name: "ECS Fargate Cluster"
    owners: [team.platform]
    x:
      aws:
        service: "ecs"
        region: "us-east-1"
      ecs:
        cluster: "formforge-prod"
        launchType: "FARGATE"
      docs:
        description: "ECS Fargate cluster running all service containers. Auto-scaling based on CPU/memory utilization targets."

  - id: aws.cloudfront
    uuid: "jBaHBHa4"
    kind: cdn
    layer: aws
    type: cloudfront
    name: "CloudFront CDN"
    owners: [team.embed]
    x:
      aws:
        service: "cloudfront"
        region: "us-east-1"
      docs:
        description: "CloudFront distribution serving the embed SDK JavaScript bundle and cached form definitions. Origin: S3 static assets bucket + embed service ALB."

  - id: aws.cognito
    uuid: "VboCqvwZ"
    kind: component
    layer: aws
    type: cognito
    name: "Cognito User Pool"
    owners: [team.platform]
    x:
      aws:
        service: "cognito"
        region: "us-east-1"
      docs:
        description: "Cognito user pool for Google OAuth federation. Auth service handles the OAuth flow, exchanges Cognito tokens, and maps to internal user records."

  - id: aws.rds
    uuid: "96nGw46F"
    kind: datastore
    layer: aws
    type: rds_postgres
    name: "RDS PostgreSQL"
    owners: [team.platform]
    x:
      aws:
        service: "rds"
        region: "us-east-1"
      db:
        engine: "postgresql"
        version: "15.4"
        multiTenant: "shared-tables"
        tables: "tenants, users, forms, questions, submissions, responses, webhooks, exports, billing_events"
        indexes: "forms(tenant_id, id), submissions(form_id, created_at), responses(submission_id)"
      tenant:
        isolation: "row-level"
        strategy: "All tables have tenant_id column. Row-level security policies enforce isolation."
      security: { dataClassification: "pii", encryptionAtRest: true }
      docs:
        description: "Primary relational database. Multi-AZ deployment, automated backups, 30-day retention. Row-level security for tenant isolation."

  - id: aws.elasticache
    uuid: "TuIBc3oa"
    kind: datastore
    layer: aws
    type: elasticache_redis
    name: "ElastiCache Redis"
    owners: [team.platform]
    x:
      aws:
        service: "elasticache"
        region: "us-east-1"
      db:
        engine: "redis"
        version: "7.0"
      cache:
        strategy: "cache-aside"
        ttl: "5m"
        eviction: "allkeys-lru"
      security: { dataClassification: "internal", encryptionAtRest: true }
      docs:
        description: "Redis cluster for session storage (refresh tokens), form definition caching, and pub/sub for real-time updates."

  - id: aws.s3.uploads
    uuid: "bZCCuoZH"
    kind: datastore
    layer: aws
    type: s3_bucket
    name: "S3 Uploads Bucket"
    owners: [team.platform]
    x:
      aws:
        service: "s3"
        region: "us-east-1"
      security: { dataClassification: "pii", encryptionAtRest: true }
      docs:
        description: "Stores file uploads from form submissions. Keys: {tenant_id}/{form_id}/{submission_id}/{file_id}. Lifecycle: move to Glacier after 1 year."

  - id: aws.s3.static
    uuid: "z01qOTSs"
    kind: datastore
    layer: aws
    type: s3_bucket
    name: "S3 Static Assets"
    owners: [team.embed]
    x:
      aws:
        service: "s3"
        region: "us-east-1"
      security: { dataClassification: "none" }
      docs:
        description: "Hosts the embed SDK JavaScript bundle (formforge-embed.min.js), form themes CSS, and static assets. CloudFront origin."

  - id: aws.sqs.webhooks
    uuid: "BL5vEvQ8"
    kind: queue
    layer: aws
    type: sqs
    name: "SQS Webhook Queue"
    owners: [team.platform]
    x:
      aws:
        service: "sqs"
        region: "us-east-1"
      queue:
        type: "standard"
        dlq: "formforge-webhooks-dlq"
        maxRetries: 3
        visibilityTimeout: "30s"
      docs:
        description: "Queue for webhook delivery jobs. Submission service publishes, worker service consumes. DLQ after 3 failed attempts."

  - id: aws.sqs.exports
    uuid: "iGO2omxy"
    kind: queue
    layer: aws
    type: sqs
    name: "SQS Export Queue"
    owners: [team.platform]
    x:
      aws:
        service: "sqs"
        region: "us-east-1"
      queue:
        type: "standard"
        dlq: "formforge-exports-dlq"
        maxRetries: 2
        visibilityTimeout: "300s"
      docs:
        description: "Queue for async export jobs (CSV/JSON). Longer visibility timeout for large exports."

  # ── Data Layer: Logical Data Stores ──
  - id: db.postgres
    uuid: "Bb4n1Iuh"
    kind: datastore
    layer: data
    type: postgres
    name: "PostgreSQL"
    owners: [team.platform]
    x:
      db:
        engine: "postgresql"
        version: "15.4"
        multiTenant: "shared-tables"
        tables: "tenants, users, forms, questions, submissions, responses, webhooks, webhook_deliveries, exports, billing_events"
        indexes: "forms(tenant_id, id), submissions(form_id, created_at), responses(submission_id), webhook_deliveries(webhook_id, created_at)"
      tenant:
        isolation: "row-level"
        strategy: "RLS policies on all tenant-scoped tables. Tenant ID extracted from JWT and set as session variable."
      security: { dataClassification: "pii", encryptionAtRest: true }
      docs:
        description: "Primary database for all application data. Key tables: tenants (workspace/org), users (team members), forms (form definitions), questions (form fields), submissions (collected responses), webhooks (notification config)."

  - id: db.redis
    uuid: "g831VOMJ"
    kind: datastore
    layer: data
    type: redis
    name: "Redis"
    owners: [team.platform]
    x:
      db:
        engine: "redis"
        version: "7.0"
      cache:
        strategy: "cache-aside"
        ttl: "5m"
        eviction: "allkeys-lru"
      security: { dataClassification: "internal" }
      docs:
        description: "Used for: (1) Session/refresh token storage with TTL, (2) Published form definition cache (5min TTL), (3) Export job status tracking."

  - id: store.s3-uploads
    uuid: "JMBqAVww"
    kind: datastore
    layer: data
    type: s3
    name: "S3 File Storage"
    owners: [team.platform]
    x:
      security: { dataClassification: "pii", encryptionAtRest: true }
      docs:
        description: "File upload storage for form submission attachments. Accessed via presigned URLs generated by the File Service."

  - id: store.s3-exports
    uuid: "KYALkdd7"
    kind: datastore
    layer: data
    type: s3
    name: "S3 Export Storage"
    owners: [team.platform]
    x:
      security: { dataClassification: "pii", encryptionAtRest: true }
      docs:
        description: "Temporary storage for generated CSV/JSON export files. Auto-deleted after 24 hours via lifecycle policy."

  # ── Code Layer: Repositories ──
  - id: code.frontend
    uuid: "VbwV9s2Z"
    kind: code
    layer: code
    type: repo
    name: "formforge-web"
    tags: ["react", "typescript"]
    owners: [team.product]
    x:
      docs:
        description: "React SPA. Vite build, TypeScript, Tailwind CSS, React Query, Zustand, React DnD. Contains form editor, dashboard, settings, and all authenticated UI."

  - id: code.api
    uuid: "1dG3pQuM"
    kind: code
    layer: code
    type: repo
    name: "formforge-api"
    tags: ["express", "typescript"]
    owners: [team.platform]
    x:
      docs:
        description: "Express.js monorepo containing all backend services. Shared middleware for auth, tenant resolution. Prisma ORM for database access."

  - id: code.embed-sdk
    uuid: "k0fxUbEs"
    kind: code
    layer: code
    type: repo
    name: "formforge-embed-sdk"
    tags: ["sdk", "javascript"]
    owners: [team.embed]
    x:
      docs:
        description: "Lightweight JavaScript SDK (~15KB gzipped) that renders forms in an iframe or inline. Published to CDN. Usage: <script src=formforge.js data-form-id=xxx></script>"

  - id: code.infra
    uuid: "3pwDKwAl"
    kind: code
    layer: code
    type: repo
    name: "formforge-infra"
    tags: ["terraform", "iac"]
    owners: [team.platform]
    x:
      docs:
        description: "Terraform IaC for all AWS resources: VPC, ECS, RDS, ElastiCache, S3, SQS, CloudFront, ALB, IAM, CloudWatch. GitHub Actions for CI/CD."

  - id: code.shared
    uuid: "wtWrPWeS"
    kind: code
    layer: code
    type: repo
    name: "formforge-shared"
    tags: ["types", "utils"]
    owners: [team.platform]
    x:
      docs:
        description: "Shared TypeScript types, validation schemas (Zod), and utility functions used by both frontend and backend. Published as internal npm package."

  # ── Code Layer: Functions (Auth Service) ──
  - id: code.fn.handleSignup
    uuid: "XXKDe4xa"
    kind: code
    layer: code
    type: function
    name: "handleSignup(req, res)"
    tags: ["auth", "signup"]
    owners: [team.platform]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/auth/handlers/signup.ts"
      line_start: 1
      line_end: 120
      symbol: "handleSignup"
    x:
      docs:
        description: "Validates signup payload (Zod), checks for existing user by email, hashes password with bcrypt (12 rounds), creates tenant + user in a transaction, issues JWT access + refresh tokens."

  - id: code.fn.handleLogin
    uuid: "gMpYkGSE"
    kind: code
    layer: code
    type: function
    name: "handleLogin(req, res)"
    tags: ["auth", "login"]
    owners: [team.platform]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/auth/handlers/login.ts"
      line_start: 1
      line_end: 95
      symbol: "handleLogin"
    x:
      docs:
        description: "Validates login credentials, compares bcrypt hash, issues JWT access token (15min) and refresh token (7d stored in Redis)."

  - id: code.fn.refreshToken
    uuid: "vaXg45l9"
    kind: code
    layer: code
    type: function
    name: "refreshToken(req, res)"
    tags: ["auth", "jwt"]
    owners: [team.platform]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/auth/handlers/refresh.ts"
      line_start: 1
      line_end: 65
      symbol: "refreshToken"
    x:
      docs:
        description: "Validates refresh token from Redis, checks expiry, rotates refresh token, issues new access token."

  # ── Code Layer: Functions (Form Service) ──
  - id: code.fn.listForms
    uuid: "jYa4idII"
    kind: code
    layer: code
    type: function
    name: "listForms(req, res)"
    tags: ["forms", "crud"]
    owners: [team.product]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/form/handlers/list.ts"
      line_start: 1
      line_end: 85
      symbol: "listForms"
    x:
      docs:
        description: "Lists forms for current tenant with cursor pagination, search by title, filter by status (draft/published). Uses Prisma with RLS tenant scoping."

  - id: code.fn.createForm
    uuid: "cvHBhY4r"
    kind: code
    layer: code
    type: function
    name: "createForm(req, res)"
    tags: ["forms", "crud"]
    owners: [team.product]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/form/handlers/create.ts"
      line_start: 1
      line_end: 70
      symbol: "createForm"
    x:
      docs:
        description: "Creates new form with default theme. Enforces plan limits (Free: 3 forms max). Sets status to draft."

  - id: code.fn.getForm
    uuid: "NX1ZZXf7"
    kind: code
    layer: code
    type: function
    name: "getForm(req, res)"
    tags: ["forms", "crud"]
    owners: [team.product]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/form/handlers/get.ts"
      line_start: 1
      line_end: 55
      symbol: "getForm"
    x:
      docs:
        description: "Returns full form definition with all questions, theme config, and settings. Joins forms, questions, and form_settings tables."

  - id: code.fn.updateForm
    uuid: "f5KyD450"
    kind: code
    layer: code
    type: function
    name: "updateForm(req, res)"
    tags: ["forms", "crud"]
    owners: [team.product]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/form/handlers/update.ts"
      line_start: 1
      line_end: 110
      symbol: "updateForm"
    x:
      docs:
        description: "Updates form definition with partial updates. Validates question structure with Zod. Upserts questions in a transaction."

  - id: code.fn.publishForm
    uuid: "5nGSWcmV"
    kind: code
    layer: code
    type: function
    name: "publishForm(req, res)"
    tags: ["forms", "publish"]
    owners: [team.product]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/form/handlers/publish.ts"
      line_start: 1
      line_end: 90
      symbol: "publishForm"
    x:
      docs:
        description: "Validates form (min 1 question), snapshots current definition, increments version, invalidates CDN cache, returns embed URL."

  # ── Code Layer: Functions (Submission Service) ──
  - id: code.fn.createSubmission
    uuid: "rPrYrUem"
    kind: code
    layer: code
    type: function
    name: "createSubmission(req, res)"
    tags: ["submissions", "public"]
    owners: [team.product]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/submission/handlers/create.ts"
      line_start: 1
      line_end: 160
      symbol: "createSubmission"
    x:
      docs:
        description: "Public endpoint. Validates responses against published form schema (required fields, types, choice validation). Inserts submission + responses in transaction. Enqueues webhook delivery and analytics events via SQS."

  - id: code.fn.listSubmissions
    uuid: "5RJmYFky"
    kind: code
    layer: code
    type: function
    name: "listSubmissions(req, res)"
    tags: ["submissions", "crud"]
    owners: [team.product]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/submission/handlers/list.ts"
      line_start: 1
      line_end: 95
      symbol: "listSubmissions"
    x:
      docs:
        description: "Lists submissions for a form with cursor pagination. Supports date range filter and full-text search across responses."

  - id: code.fn.getSubmission
    uuid: "Mma4Zacb"
    kind: code
    layer: code
    type: function
    name: "getSubmission(req, res)"
    tags: ["submissions", "crud"]
    owners: [team.product]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/submission/handlers/get.ts"
      line_start: 1
      line_end: 60
      symbol: "getSubmission"
    x:
      docs:
        description: "Returns individual submission with all responses, file references, and metadata (timestamp, IP, user agent)."

  - id: code.fn.exportSubmissions
    uuid: "W7Xh97Us"
    kind: code
    layer: code
    type: function
    name: "exportSubmissions(req, res)"
    tags: ["submissions", "export"]
    owners: [team.product]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/submission/handlers/export.ts"
      line_start: 1
      line_end: 50
      symbol: "exportSubmissions"
    x:
      docs:
        description: "Initiates async export job. Validates date range, enqueues to SQS export queue, returns exportId for polling."

  # ── Code Layer: Functions (Embed, File, Notification, Billing) ──
  - id: code.fn.getEmbedForm
    uuid: "nkDtgEFG"
    kind: code
    layer: code
    type: function
    name: "getEmbedForm(req, res)"
    tags: ["embed", "public"]
    owners: [team.embed]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/embed/handlers/getForm.ts"
      line_start: 1
      line_end: 75
      symbol: "getEmbedForm"
    x:
      docs:
        description: "Public endpoint. Checks Redis cache first, falls back to Form Service. Returns published form definition with theme and questions. Sets Cache-Control headers for CDN."

  - id: code.fn.uploadFile
    uuid: "1CkPU5eR"
    kind: code
    layer: code
    type: function
    name: "uploadFile(req, res)"
    tags: ["files", "upload"]
    owners: [team.platform]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/file/handlers/upload.ts"
      line_start: 1
      line_end: 80
      symbol: "uploadFile"
    x:
      docs:
        description: "Validates content type and size (max 10MB). Generates presigned S3 PUT URL scoped to tenant prefix. Returns uploadUrl and fileId."

  - id: code.fn.deliverWebhook
    uuid: "Ujc6vnGz"
    kind: code
    layer: code
    type: function
    name: "deliverWebhook(job)"
    tags: ["webhooks", "worker"]
    owners: [team.platform]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/worker/jobs/webhookDelivery.ts"
      line_start: 1
      line_end: 120
      symbol: "deliverWebhook"
    x:
      docs:
        description: "Processes webhook delivery from SQS. Fetches webhook config, constructs payload with HMAC signature, performs HTTP POST with 5s timeout. Records delivery attempt (status, response code). Retries with exponential backoff on failure."

  - id: code.fn.handleCheckout
    uuid: "bmoBABrr"
    kind: code
    layer: code
    type: function
    name: "handleCheckout(req, res)"
    tags: ["billing", "stripe"]
    owners: [team.platform]
    locator:
      uri: "git://github.com/formforge/formforge-api"
      path: "src/services/billing/handlers/checkout.ts"
      line_start: 1
      line_end: 65
      symbol: "handleCheckout"
    x:
      docs:
        description: "Creates Stripe Checkout session for plan upgrade. Maps tenant to Stripe customer. Returns checkout URL for client redirect."

  # ── Code Layer: Frontend Functions ──
  - id: code.fn.FormEditor
    uuid: "gP8zoFmb"
    kind: code
    layer: code
    type: function
    name: "FormEditor()"
    tags: ["react", "editor"]
    owners: [team.product]
    locator:
      uri: "git://github.com/formforge/formforge-web"
      path: "src/pages/FormEditor/FormEditor.tsx"
      line_start: 1
      line_end: 280
      symbol: "FormEditor"
    x:
      docs:
        description: "Main form editor React component. Three-panel layout: QuestionPalette (left), DragDropCanvas (center), QuestionSettingsPanel (right). Uses Zustand form store with undo/redo and React DnD for drag-drop."

  - id: code.fn.FormRenderer
    uuid: "L1jVvQmZ"
    kind: code
    layer: code
    type: function
    name: "FormRenderer()"
    tags: ["react", "render"]
    owners: [team.product]
    locator:
      uri: "git://github.com/formforge/formforge-web"
      path: "src/components/FormRenderer/FormRenderer.tsx"
      line_start: 1
      line_end: 200
      symbol: "FormRenderer"
    x:
      docs:
        description: "Shared form rendering component used by both preview and embed SDK. Renders questions based on type, handles validation, manages form state, and submits responses."

  - id: code.fn.EmbedWidget
    uuid: "vRdhRwXy"
    kind: code
    layer: code
    type: function
    name: "EmbedWidget()"
    tags: ["embed", "sdk"]
    owners: [team.embed]
    locator:
      uri: "git://github.com/formforge/formforge-embed-sdk"
      path: "src/widget/EmbedWidget.ts"
      line_start: 1
      line_end: 150
      symbol: "EmbedWidget"
    x:
      docs:
        description: "Entry point for the embed SDK. Auto-discovers script tags with data-form-id, creates iframe or inline container, fetches form definition from embed API, renders form, handles submission, and posts completion event to parent window."

  # ── Ops Layer: Monitoring ──
  - id: ops.cloudwatch
    uuid: "YrVRQgUe"
    kind: component
    layer: ops
    type: monitoring
    name: "CloudWatch Logs & Metrics"
    owners: [team.platform]
    x:
      aws:
        service: "cloudwatch"
        region: "us-east-1"
      docs:
        description: "Centralized logging for all ECS containers. Custom metrics for submission rate, error rate. Log Insights queries for debugging."

  - id: ops.alerts
    uuid: "ldbqqmjO"
    kind: component
    layer: ops
    type: alerting
    name: "CloudWatch Alarms + SNS"
    owners: [team.platform]
    x:
      aws:
        service: "sns"
        region: "us-east-1"
      docs:
        description: "Alarms for: API error rate > 1%, ECS task count drops, RDS CPU > 80%, SQS DLQ messages > 0. Alerts to #platform-oncall Slack channel."

# ═══════════════════════════════
# EDGES
# ═══════════════════════════════
edges:
  # ── App Shell contains all UI screens ──
  - kind: contains
    uuid: "PNR8i2hh"
    layer: ui
    from: ui.app-shell
    to: ui.login
    x:
      docs: { description: "Login screen rendered within app shell (unauthenticated route)" }

  - kind: contains
    uuid: "5XiNKsoG"
    layer: ui
    from: ui.app-shell
    to: ui.dashboard
    x:
      docs: { description: "Dashboard screen rendered within app shell (authenticated route)" }

  - kind: contains
    uuid: "9hD7CI41"
    layer: ui
    from: ui.app-shell
    to: ui.form-editor
    x:
      docs: { description: "Form editor screen rendered within app shell" }

  - kind: contains
    uuid: "s09QE30t"
    layer: ui
    from: ui.app-shell
    to: ui.form-preview
    x:
      docs: { description: "Form preview screen rendered within app shell" }

  - kind: contains
    uuid: "o36N7atd"
    layer: ui
    from: ui.app-shell
    to: ui.submissions
    x:
      docs: { description: "Submissions list screen rendered within app shell" }

  - kind: contains
    uuid: "Vvhe4ihh"
    layer: ui
    from: ui.app-shell
    to: ui.submission-detail
    x:
      docs: { description: "Submission detail screen rendered within app shell" }

  - kind: contains
    uuid: "9RElxk0Y"
    layer: ui
    from: ui.app-shell
    to: ui.integrations
    x:
      docs: { description: "Integrations screen rendered within app shell" }

  - kind: contains
    uuid: "pY2fGxPa"
    layer: ui
    from: ui.app-shell
    to: ui.settings
    x:
      docs: { description: "Settings screen rendered within app shell" }

  - kind: contains
    uuid: "ftRcaiql"
    layer: ui
    from: ui.app-shell
    to: ui.embed
    x:
      docs: { description: "Embed code screen rendered within app shell" }

  # ── Container serves App Shell ──
  - kind: serves
    uuid: "o0jLOJYh"
    layer: runtime
    from: container.frontend
    to: ui.app-shell
    x:
      protocol: "https"
      docs: { description: "Nginx container serves the React SPA that renders the app shell and all screens" }

  # ── Actor → UI (uses) ──
  - kind: uses
    uuid: "vgLuSV3y"
    layer: product
    from: actor.form-creator
    to: ui.login
    x:
      protocol: "https"
      docs: { description: "Form creator signs up or logs in" }

  - kind: uses
    uuid: "m6OrGAmU"
    layer: product
    from: actor.form-creator
    to: ui.dashboard
    x:
      protocol: "https"
      docs: { description: "Form creator views workspace and forms" }

  - kind: uses
    uuid: "CEuB6Qu0"
    layer: product
    from: actor.form-creator
    to: ui.form-editor
    x:
      protocol: "https"
      docs: { description: "Form creator builds forms with drag-drop editor" }

  - kind: uses
    uuid: "peQVhoKz"
    layer: product
    from: actor.form-creator
    to: ui.form-preview
    x:
      protocol: "https"
      docs: { description: "Form creator previews form before publishing" }

  - kind: uses
    uuid: "873NV0TP"
    layer: product
    from: actor.form-creator
    to: ui.submissions
    x:
      protocol: "https"
      docs: { description: "Form creator reviews collected submissions" }

  - kind: uses
    uuid: "oCyzyHzW"
    layer: product
    from: actor.form-creator
    to: ui.submission-detail
    x:
      protocol: "https"
      docs: { description: "Form creator views individual submission" }

  - kind: uses
    uuid: "wFMkNAbe"
    layer: product
    from: actor.form-creator
    to: ui.integrations
    x:
      protocol: "https"
      docs: { description: "Form creator configures webhooks" }

  - kind: uses
    uuid: "77FXt54Y"
    layer: product
    from: actor.form-creator
    to: ui.settings
    x:
      protocol: "https"
      docs: { description: "Form creator manages account and billing" }

  - kind: uses
    uuid: "ooAOEhZA"
    layer: product
    from: actor.form-creator
    to: ui.embed
    x:
      protocol: "https"
      docs: { description: "Form creator gets embed code" }

  - kind: uses
    uuid: "32MlPKuo"
    layer: product
    from: actor.admin
    to: ui.settings
    x:
      protocol: "https"
      docs: { description: "Admin manages platform settings" }

  # ── UI → API triggers ──
  - kind: triggers
    uuid: "ECwtLlh8"
    layer: api
    from: ui.login
    to: api.auth.login
    x:
      protocol: "https"
      auth: { mechanism: "none" }
      http: { method: "POST", path: "/api/auth/login", contentType: "application/json" }
      payload: { format: "json", fields: "email, password" }
      security: { encryptionInTransit: true, dataClassification: "pii" }

  - kind: triggers
    uuid: "v8JiUl31"
    layer: api
    from: ui.login
    to: api.auth.signup
    x:
      protocol: "https"
      auth: { mechanism: "none" }
      http: { method: "POST", path: "/api/auth/signup", contentType: "application/json" }
      payload: { format: "json", fields: "email, password, name" }
      security: { encryptionInTransit: true, dataClassification: "pii" }

  - kind: triggers
    uuid: "ibOvFTL5"
    layer: api
    from: ui.app-shell
    to: api.auth.refresh
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "POST", path: "/api/auth/refresh", contentType: "application/json" }
      payload: { format: "json", fields: "refreshToken" }
      security: { encryptionInTransit: true, dataClassification: "internal" }
      docs: { description: "App shell refreshes access token on mount and before expiry" }

  - kind: triggers
    uuid: "RwGVUb08"
    layer: api
    from: ui.dashboard
    to: api.forms.list
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "GET", path: "/api/forms" }
      payload: { format: "json", fields: "query: cursor, search, status filter" }
      security: { encryptionInTransit: true, dataClassification: "internal" }

  - kind: triggers
    uuid: "53Oklg17"
    layer: api
    from: ui.dashboard
    to: api.forms.create
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "POST", path: "/api/forms", contentType: "application/json" }
      payload: { format: "json", fields: "title, description" }
      security: { encryptionInTransit: true, dataClassification: "internal" }

  - kind: triggers
    uuid: "ZBFr6LHN"
    layer: api
    from: ui.form-editor
    to: api.forms.get
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "GET", path: "/api/forms/{id}" }
      payload: { format: "json", fields: "response: form, questions, theme, settings" }
      security: { encryptionInTransit: true, dataClassification: "internal" }

  - kind: triggers
    uuid: "4btunwyg"
    layer: api
    from: ui.form-editor
    to: api.forms.update
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "PUT", path: "/api/forms/{id}", contentType: "application/json" }
      payload: { format: "json", fields: "title, questions[], theme, settings" }
      security: { encryptionInTransit: true, dataClassification: "internal" }

  - kind: triggers
    uuid: "kopvgN1s"
    layer: api
    from: ui.form-editor
    to: api.forms.publish
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "POST", path: "/api/forms/{id}/publish" }
      payload: { format: "json", fields: "response: publishedVersion, embedUrl" }
      security: { encryptionInTransit: true, dataClassification: "internal" }

  - kind: triggers
    uuid: "4QQciV90"
    layer: api
    from: ui.form-editor
    to: api.files.upload
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "POST", path: "/api/files/upload", contentType: "application/json" }
      payload: { format: "json", fields: "fileName, contentType, formId" }
      security: { encryptionInTransit: true, dataClassification: "pii" }
      docs: { description: "Upload file attachments for file-upload question types" }

  - kind: triggers
    uuid: "DvlM1aoX"
    layer: api
    from: ui.form-preview
    to: api.forms.get
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "GET", path: "/api/forms/{id}" }
      payload: { format: "json", fields: "response: form, questions, theme" }
      security: { encryptionInTransit: true, dataClassification: "internal" }
      docs: { description: "Loads form definition for full-screen preview rendering" }

  - kind: triggers
    uuid: "HIktNKP8"
    layer: api
    from: ui.submissions
    to: api.submissions.list
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "GET", path: "/api/forms/{formId}/submissions" }
      payload: { format: "json", fields: "query: cursor, dateFrom, dateTo, search" }
      security: { encryptionInTransit: true, dataClassification: "pii" }

  - kind: triggers
    uuid: "4OfBQRjH"
    layer: api
    from: ui.submissions
    to: api.submissions.export
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "POST", path: "/api/forms/{formId}/submissions/export", contentType: "application/json" }
      payload: { format: "json", fields: "format (csv|json), dateRange" }
      security: { encryptionInTransit: true, dataClassification: "pii" }

  - kind: triggers
    uuid: "dzJ9tiy8"
    layer: api
    from: ui.submission-detail
    to: api.submissions.get
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "GET", path: "/api/submissions/{id}" }
      payload: { format: "json", fields: "response: submission, form, files" }
      security: { encryptionInTransit: true, dataClassification: "pii" }

  - kind: triggers
    uuid: "MG692H0q"
    layer: api
    from: ui.integrations
    to: api.webhooks.manage
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "POST", path: "/api/webhooks", contentType: "application/json" }
      payload: { format: "json", fields: "formId, url, events[], secret" }
      security: { encryptionInTransit: true, dataClassification: "internal" }

  - kind: triggers
    uuid: "p5xZPuJp"
    layer: api
    from: ui.settings
    to: api.billing.checkout
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "POST", path: "/api/billing/checkout", contentType: "application/json" }
      payload: { format: "json", fields: "planId (pro|business)" }
      security: { encryptionInTransit: true, dataClassification: "pci" }

  - kind: triggers
    uuid: "c0pmxPjn"
    layer: api
    from: ui.embed
    to: api.forms.get
    x:
      protocol: "https"
      auth: { mechanism: "jwt" }
      http: { method: "GET", path: "/api/forms/{id}" }
      payload: { format: "json", fields: "response: form (for published URL and embed code)" }
      security: { encryptionInTransit: true, dataClassification: "internal" }
      docs: { description: "Loads form to display embed code and share link" }

  # ── Embed flow: Responder → CDN → Embed → Submit ──
  - kind: uses
    uuid: "MFIEb7jX"
    layer: product
    from: actor.form-responder
    to: aws.cloudfront
    x:
      protocol: "https"
      docs: { description: "Form responder loads embedded form via CDN-served SDK script" }
      security: { encryptionInTransit: true }

  - kind: triggers
    uuid: "27l0QhUJ"
    layer: api
    from: aws.cloudfront
    to: api.forms.embed
    x:
      protocol: "https"
      auth: { mechanism: "none" }
      http: { method: "GET", path: "/api/embed/{formId}" }
      payload: { format: "json", fields: "response: form definition, theme, questions" }
      security: { encryptionInTransit: true, dataClassification: "none" }

  - kind: triggers
    uuid: "FW04wX5g"
    layer: api
    from: aws.cloudfront
    to: api.submissions.create
    x:
      protocol: "https"
      auth: { mechanism: "none" }
      http: { method: "POST", path: "/api/submit/{formId}", contentType: "application/json" }
      payload: { format: "json", fields: "responses (Record<questionId, answer>), metadata (referrer)" }
      security: { encryptionInTransit: true, dataClassification: "pii" }

  # ── API Gateway routing to services ──
  - kind: routes
    uuid: "JfFYjtla"
    layer: runtime
    from: container.api-gateway
    to: container.form-svc
    x:
      protocol: "http"
      auth: { mechanism: "jwt" }
      http: { path: "/api/forms/*" }
      net: { crossesBoundary: false }

  - kind: routes
    uuid: "V3p1nCxs"
    layer: runtime
    from: container.api-gateway
    to: container.submission-svc
    x:
      protocol: "http"
      auth: { mechanism: "jwt" }
      http: { path: "/api/submissions/*, /api/submit/*" }
      net: { crossesBoundary: false }

  - kind: routes
    uuid: "DO0C4Z1o"
    layer: runtime
    from: container.api-gateway
    to: container.embed-svc
    x:
      protocol: "http"
      auth: { mechanism: "none" }
      http: { path: "/api/embed/*" }
      net: { crossesBoundary: false }

  # ── Service → Service calls ──
  - kind: authenticates
    uuid: "v1tUpsCI"
    layer: logical
    from: svc.form
    to: svc.auth
    x:
      protocol: "http"
      auth: { mechanism: "jwt" }
      http: { method: "POST", path: "/internal/auth/validate" }
      payload: { format: "json", fields: "request: Authorization header; response: userId, tenantId, roles" }
      security: { encryptionInTransit: true, dataClassification: "internal" }

  - kind: authenticates
    uuid: "U8jvZAHu"
    layer: logical
    from: svc.auth
    to: aws.cognito
    x:
      protocol: "https"
      auth: { mechanism: "oauth2" }
      payload: { format: "json", fields: "Google OAuth code exchange, token validation" }
      security: { encryptionInTransit: true, dataClassification: "pii" }
      docs: { description: "Auth service delegates Google OAuth to Cognito for federation, then maps to internal user" }

  - kind: calls
    uuid: "B0qsTxex"
    layer: logical
    from: svc.submission
    to: svc.notification
    x:
      protocol: "event"
      payload: { format: "json", fields: "formId, submissionId, webhookUrls, submissionPayload" }
      docs: { description: "Submission service enqueues webhook delivery after new submission" }

  - kind: calls
    uuid: "153oRBIl"
    layer: logical
    from: svc.submission
    to: svc.analytics
    x:
      protocol: "event"
      payload: { format: "json", fields: "formId, eventType (view|start|complete), metadata" }
      docs: { description: "Submission service emits analytics event on form view/start/complete" }

  - kind: calls
    uuid: "9kBUlhrX"
    layer: logical
    from: svc.submission
    to: svc.file
    x:
      protocol: "http"
      auth: { mechanism: "jwt" }
      http: { method: "POST", path: "/internal/files/presign" }
      payload: { format: "json", fields: "fileName, contentType, formId, submissionId" }
      docs: { description: "Get presigned upload URL for file attachments" }

  - kind: calls
    uuid: "nx2pDgtE"
    layer: logical
    from: svc.billing
    to: svc.auth
    x:
      protocol: "http"
      auth: { mechanism: "jwt" }
      http: { method: "GET", path: "/internal/auth/tenant/{id}" }
      payload: { format: "json", fields: "response: tenantId, plan, stripeCustomerId" }
      docs: { description: "Look up tenant details for Stripe customer mapping" }

  - kind: calls
    uuid: "s3ehPjm2"
    layer: logical
    from: svc.embed
    to: svc.form
    x:
      protocol: "http"
      auth: { mechanism: "none" }
      http: { method: "GET", path: "/internal/forms/{id}/published" }
      payload: { format: "json", fields: "response: published form definition, questions, theme" }
      docs: { description: "Fetch published form definition (cache miss path)" }

  # ── Service implements API ──
  - kind: implements
    uuid: "2cyEOb2X"
    layer: logical
    from: svc.auth
    to: api.auth.signup
    x: { protocol: "event" }

  - kind: implements
    uuid: "qd34ZQvx"
    layer: logical
    from: svc.auth
    to: api.auth.login
    x: { protocol: "event" }

  - kind: implements
    uuid: "VOuEjWsO"
    layer: logical
    from: svc.auth
    to: api.auth.refresh
    x: { protocol: "event" }

  - kind: implements
    uuid: "qXDaWT1j"
    layer: logical
    from: svc.form
    to: api.forms.list
    x: { protocol: "event" }

  - kind: implements
    uuid: "rM4y2D01"
    layer: logical
    from: svc.form
    to: api.forms.create
    x: { protocol: "event" }

  - kind: implements
    uuid: "RBSyFhz7"
    layer: logical
    from: svc.form
    to: api.forms.get
    x: { protocol: "event" }

  - kind: implements
    uuid: "o42cbqQY"
    layer: logical
    from: svc.form
    to: api.forms.update
    x: { protocol: "event" }

  - kind: implements
    uuid: "E0z6AJOs"
    layer: logical
    from: svc.form
    to: api.forms.publish
    x: { protocol: "event" }

  - kind: implements
    uuid: "aql2ZMmc"
    layer: logical
    from: svc.embed
    to: api.forms.embed
    x: { protocol: "event" }

  - kind: implements
    uuid: "lXlOW4F6"
    layer: logical
    from: svc.submission
    to: api.submissions.create
    x: { protocol: "event" }

  - kind: implements
    uuid: "kAUWH8ST"
    layer: logical
    from: svc.submission
    to: api.submissions.list
    x: { protocol: "event" }

  - kind: implements
    uuid: "qCEDkANf"
    layer: logical
    from: svc.submission
    to: api.submissions.get
    x: { protocol: "event" }

  - kind: implements
    uuid: "cgQabNst"
    layer: logical
    from: svc.submission
    to: api.submissions.export
    x: { protocol: "event" }

  - kind: implements
    uuid: "tIQG1ZWY"
    layer: logical
    from: svc.file
    to: api.files.upload
    x: { protocol: "event" }

  - kind: implements
    uuid: "ISMOXh7q"
    layer: logical
    from: svc.notification
    to: api.webhooks.manage
    x: { protocol: "event" }

  - kind: implements
    uuid: "K3juRTpL"
    layer: logical
    from: svc.billing
    to: api.billing.checkout
    x: { protocol: "event" }

  # ── Container implements Service ──
  - kind: implements
    uuid: "Ltk5D5q1"
    layer: runtime
    from: container.api-gateway
    to: svc.auth
    x: { protocol: "event" }

  - kind: implements
    uuid: "o6DeZeyh"
    layer: runtime
    from: container.api-gateway
    to: svc.file
    x:
      protocol: "event"
      docs: { description: "API gateway container hosts the file service endpoints" }

  - kind: implements
    uuid: "4s9TCRIT"
    layer: runtime
    from: container.api-gateway
    to: svc.billing
    x:
      protocol: "event"
      docs: { description: "API gateway container hosts billing/checkout endpoints" }

  - kind: implements
    uuid: "gQim9T9q"
    layer: runtime
    from: container.api-gateway
    to: svc.analytics
    x:
      protocol: "event"
      docs: { description: "API gateway container hosts analytics query endpoints" }

  - kind: implements
    uuid: "kP1ZyE8h"
    layer: runtime
    from: container.form-svc
    to: svc.form
    x: { protocol: "event" }

  - kind: implements
    uuid: "Hwmg3UQ3"
    layer: runtime
    from: container.submission-svc
    to: svc.submission
    x: { protocol: "event" }

  - kind: implements
    uuid: "WD9X4GVU"
    layer: runtime
    from: container.embed-svc
    to: svc.embed
    x: { protocol: "event" }

  - kind: implements
    uuid: "rBLR1uYO"
    layer: runtime
    from: container.worker
    to: svc.worker
    x: { protocol: "event" }

  - kind: implements
    uuid: "1eHNPY4H"
    layer: runtime
    from: container.worker
    to: svc.notification
    x:
      protocol: "event"
      docs: { description: "Worker container runs notification/webhook delivery" }

  # ── Service → Data (reads/writes) ──
  - kind: reads
    uuid: "jLetVYh6"
    layer: data
    from: svc.auth
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "pii" }
      payload: { fields: "SELECT users, tenants by email/id" }

  - kind: writes
    uuid: "pUBBzO16"
    layer: data
    from: svc.auth
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "pii" }
      payload: { fields: "INSERT user, UPDATE last_login" }

  - kind: writes
    uuid: "IcqGZG7d"
    layer: data
    from: svc.auth
    to: db.redis
    x:
      protocol: "kv"
      auth: { mechanism: "none" }
      security: { dataClassification: "pii" }
      payload: { fields: "SET refresh_token:{id} with TTL 7d" }

  - kind: reads
    uuid: "kDHxjqI9"
    layer: data
    from: svc.auth
    to: db.redis
    x:
      protocol: "kv"
      auth: { mechanism: "none" }
      security: { dataClassification: "pii" }
      payload: { fields: "GET refresh_token:{id} for token validation" }

  - kind: reads
    uuid: "232TFciC"
    layer: data
    from: svc.form
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "internal" }
      payload: { fields: "SELECT forms, questions WHERE tenant_id = ?" }

  - kind: writes
    uuid: "JEtwEfyK"
    layer: data
    from: svc.form
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "internal" }
      payload: { fields: "INSERT/UPDATE forms, questions; snapshot on publish" }

  - kind: reads
    uuid: "p5tjYK7k"
    layer: data
    from: svc.submission
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "pii" }
      payload: { fields: "SELECT submissions, responses WHERE form_id = ?" }

  - kind: writes
    uuid: "PL64DgDT"
    layer: data
    from: svc.submission
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "pii" }
      payload: { fields: "INSERT submission, INSERT responses[]" }

  - kind: caches
    uuid: "HiU22E4z"
    layer: data
    from: svc.embed
    to: db.redis
    x:
      protocol: "kv"
      auth: { mechanism: "none" }
      security: { dataClassification: "none" }
      payload: { fields: "GET/SET form_cache:{formId} TTL 5min" }

  - kind: reads
    uuid: "OnMe4kNU"
    layer: data
    from: svc.billing
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "pci" }
      payload: { fields: "SELECT billing_events, tenants WHERE tenant_id = ?" }

  - kind: writes
    uuid: "KOyYCMg8"
    layer: data
    from: svc.billing
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "pci" }
      payload: { fields: "INSERT billing_events, UPDATE tenant plan" }

  - kind: reads
    uuid: "Mz853WtG"
    layer: data
    from: svc.analytics
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "internal" }
      payload: { fields: "Aggregate queries: COUNT submissions GROUP BY date, question" }

  - kind: writes
    uuid: "Y1J828j6"
    layer: data
    from: svc.file
    to: store.s3-uploads
    x:
      protocol: "https"
      auth: { mechanism: "sigv4" }
      security: { dataClassification: "pii" }
      payload: { fields: "presigned PUT to s3://{tenant}/{form}/{submission}/{file}" }

  - kind: writes
    uuid: "3vniEf8X"
    layer: data
    from: svc.worker
    to: store.s3-exports
    x:
      protocol: "https"
      auth: { mechanism: "sigv4" }
      security: { dataClassification: "pii" }
      payload: { fields: "PUT export CSV/JSON to s3://exports/{tenant}/{exportId}" }

  - kind: reads
    uuid: "wI63zU31"
    layer: data
    from: svc.worker
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "pii" }
      payload: { fields: "SELECT submissions, responses for export job" }

  - kind: reads
    uuid: "9nDzV0bb"
    layer: data
    from: svc.notification
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "internal" }
      payload: { fields: "SELECT webhook config by formId" }

  - kind: writes
    uuid: "85GBfChO"
    layer: data
    from: svc.notification
    to: db.postgres
    x:
      protocol: "sql"
      auth: { mechanism: "none" }
      security: { dataClassification: "internal" }
      payload: { fields: "INSERT webhook_deliveries (status, response_code, timestamp)" }

  # ── Service → Queue (publishes/subscribes) ──
  - kind: publishes
    uuid: "Q6cO5RX7"
    layer: data
    from: svc.submission
    to: aws.sqs.webhooks
    x:
      protocol: "event"
      payload: { format: "json", fields: "formId, submissionId, webhookUrls, submissionPayload" }
      retry: { maxRetries: 3, backoff: "exponential", dlq: "formforge-webhooks-dlq" }

  - kind: publishes
    uuid: "aokhTdsm"
    layer: data
    from: svc.submission
    to: aws.sqs.exports
    x:
      protocol: "event"
      payload: { format: "json", fields: "formId, exportId, format (csv|json), dateRange" }
      retry: { maxRetries: 2, backoff: "exponential", dlq: "formforge-exports-dlq" }

  - kind: subscribes
    uuid: "fFF2cyuN"
    layer: data
    from: svc.worker
    to: aws.sqs.webhooks
    x:
      protocol: "event"
      docs: { description: "Worker polls webhook queue, delivers HTTP POST to configured URLs with HMAC signature" }

  - kind: subscribes
    uuid: "QsEhW66y"
    layer: data
    from: svc.worker
    to: aws.sqs.exports
    x:
      protocol: "event"
      docs: { description: "Worker polls export queue, generates CSV/JSON from submissions, uploads to S3" }

  # ── AWS infrastructure flows ──
  - kind: routes
    uuid: "W4Oucxxc"
    layer: aws
    from: aws.alb
    to: container.api-gateway
    x:
      protocol: "https"
      http: { path: "/api/*" }
      net: { crossesBoundary: true }
      security: { encryptionInTransit: true }

  - kind: routes
    uuid: "CqrmBkAC"
    layer: aws
    from: aws.alb
    to: container.frontend
    x:
      protocol: "https"
      http: { path: "/*" }
      net: { crossesBoundary: true }
      security: { encryptionInTransit: true }

  - kind: serves
    uuid: "16113xUU"
    layer: aws
    from: aws.cloudfront
    to: aws.s3.static
    x:
      protocol: "https"
      auth: { mechanism: "sigv4" }
      security: { encryptionInTransit: true, dataClassification: "none" }
      docs: { description: "CDN serves embed SDK bundle and static assets from S3 origin" }

  - kind: routes
    uuid: "ZyGt6ZVd"
    layer: aws
    from: aws.cloudfront
    to: aws.alb
    x:
      protocol: "https"
      http: { path: "/api/embed/*, /api/submit/*" }
      net: { crossesBoundary: false }
      security: { encryptionInTransit: true }
      docs: { description: "CDN forwards API requests to ALB for embed and submission endpoints" }

  # ── AWS infrastructure → logical data (implements) ──
  - kind: implements
    uuid: "gwJFQMiy"
    layer: aws
    from: aws.rds
    to: db.postgres
    x:
      protocol: "sql"
      docs: { description: "RDS PostgreSQL instance implements the logical PostgreSQL datastore" }

  - kind: implements
    uuid: "DeRhfLuD"
    layer: aws
    from: aws.elasticache
    to: db.redis
    x:
      protocol: "kv"
      docs: { description: "ElastiCache Redis cluster implements the logical Redis datastore" }

  - kind: implements
    uuid: "zTi9muML"
    layer: aws
    from: aws.s3.uploads
    to: store.s3-uploads
    x:
      protocol: "https"
      docs: { description: "S3 uploads bucket implements the logical file storage" }

  # ── ECS cluster contains all containers ──
  - kind: contains
    uuid: "59Qa4d5k"
    layer: aws
    from: aws.ecs-cluster
    to: container.frontend
    x:
      docs: { description: "ECS cluster runs the frontend container as a Fargate task" }

  - kind: contains
    uuid: "ChLIEz3B"
    layer: aws
    from: aws.ecs-cluster
    to: container.api-gateway
    x:
      docs: { description: "ECS cluster runs the API gateway container as a Fargate task" }

  - kind: contains
    uuid: "pVMHnOZn"
    layer: aws
    from: aws.ecs-cluster
    to: container.form-svc
    x:
      docs: { description: "ECS cluster runs the form service container as a Fargate task" }

  - kind: contains
    uuid: "VDzxlWIH"
    layer: aws
    from: aws.ecs-cluster
    to: container.submission-svc
    x:
      docs: { description: "ECS cluster runs the submission service container as a Fargate task" }

  - kind: contains
    uuid: "0TYPEuWm"
    layer: aws
    from: aws.ecs-cluster
    to: container.embed-svc
    x:
      docs: { description: "ECS cluster runs the embed service container as a Fargate task" }

  - kind: contains
    uuid: "tQKPL9e0"
    layer: aws
    from: aws.ecs-cluster
    to: container.worker
    x:
      docs: { description: "ECS cluster runs the worker container as a Fargate task" }

  # ── Boundary containment ──
  - kind: contains
    uuid: "la9iwkLW"
    layer: runtime
    from: boundary.public
    to: aws.cloudfront
    x: { protocol: "event" }

  - kind: contains
    uuid: "DnEPLsQy"
    layer: runtime
    from: boundary.public
    to: aws.alb
    x: { protocol: "event" }

  - kind: contains
    uuid: "1d8seg2z"
    layer: runtime
    from: boundary.vpc
    to: container.api-gateway
    x: { protocol: "event" }

  - kind: contains
    uuid: "9q7bICb1"
    layer: runtime
    from: boundary.vpc
    to: container.form-svc
    x: { protocol: "event" }

  - kind: contains
    uuid: "mthHxf8u"
    layer: runtime
    from: boundary.vpc
    to: container.submission-svc
    x: { protocol: "event" }

  - kind: contains
    uuid: "gV40VUew"
    layer: runtime
    from: boundary.vpc
    to: container.embed-svc
    x: { protocol: "event" }

  - kind: contains
    uuid: "gpa2D1Wu"
    layer: runtime
    from: boundary.vpc
    to: container.worker
    x: { protocol: "event" }

  - kind: contains
    uuid: "TRYmxFre"
    layer: runtime
    from: boundary.vpc
    to: db.postgres
    x: { protocol: "event" }

  - kind: contains
    uuid: "v6cs1gpn"
    layer: runtime
    from: boundary.vpc
    to: db.redis
    x: { protocol: "event" }

  # ── Code → Service implements ──
  - kind: implements
    uuid: "zQc9rgbz"
    layer: code
    from: code.frontend
    to: container.frontend
    x: { protocol: "event" }

  - kind: implements
    uuid: "2f5qSMAL"
    layer: code
    from: code.api
    to: container.api-gateway
    x: { protocol: "event" }

  - kind: implements
    uuid: "Vk5vAriE"
    layer: code
    from: code.api
    to: container.form-svc
    x: { protocol: "event" }

  - kind: implements
    uuid: "clSAakfA"
    layer: code
    from: code.api
    to: container.submission-svc
    x: { protocol: "event" }

  - kind: implements
    uuid: "AB2AGosr"
    layer: code
    from: code.embed-sdk
    to: container.embed-svc
    x: { protocol: "event" }

  - kind: implements
    uuid: "6RSmN6yD"
    layer: code
    from: code.api
    to: container.worker
    x: { protocol: "event" }

  - kind: deploys
    uuid: "k6ms22l6"
    layer: code
    from: code.infra
    to: aws.ecs-cluster
    x:
      protocol: "event"
      docs: { description: "Terraform provisions and manages ECS cluster and all AWS resources" }

  - kind: deploys
    uuid: "Bgp89hwC"
    layer: code
    from: code.infra
    to: aws.rds
    x: { protocol: "event" }

  - kind: deploys
    uuid: "hckQU22J"
    layer: code
    from: code.infra
    to: aws.elasticache
    x: { protocol: "event" }

  - kind: deploys
    uuid: "2NUa5TiE"
    layer: code
    from: code.infra
    to: aws.sqs.webhooks
    x: { protocol: "event" }

  - kind: deploys
    uuid: "sz3mIx8g"
    layer: code
    from: code.infra
    to: aws.sqs.exports
    x: { protocol: "event" }

  - kind: deploys
    uuid: "WMwC1dlO"
    layer: code
    from: code.infra
    to: aws.cloudfront
    x: { protocol: "event" }

  - kind: deploys
    uuid: "XzPbbw1d"
    layer: code
    from: code.infra
    to: aws.alb
    x: { protocol: "event" }

  - kind: deploys
    uuid: "5jSNaT5q"
    layer: code
    from: code.infra
    to: aws.s3.uploads
    x: { protocol: "event" }

  - kind: deploys
    uuid: "YVvCqMnn"
    layer: code
    from: code.infra
    to: aws.s3.static
    x: { protocol: "event" }

  - kind: deploys
    uuid: "l2sxSBdl"
    layer: code
    from: code.embed-sdk
    to: aws.s3.static
    x:
      protocol: "event"
      docs: { description: "Embed SDK build artifacts deployed to S3 static assets bucket" }

  # ── Code functions → API interfaces (implements) ──
  - kind: implements
    uuid: "OHbW4Mhk"
    layer: code
    from: code.fn.handleSignup
    to: api.auth.signup
    x: { protocol: "event" }

  - kind: implements
    uuid: "gsnr0dz6"
    layer: code
    from: code.fn.handleLogin
    to: api.auth.login
    x: { protocol: "event" }

  - kind: implements
    uuid: "tmZKw32R"
    layer: code
    from: code.fn.refreshToken
    to: api.auth.refresh
    x: { protocol: "event" }

  - kind: implements
    uuid: "C2dHaMgS"
    layer: code
    from: code.fn.listForms
    to: api.forms.list
    x: { protocol: "event" }

  - kind: implements
    uuid: "ZqHYAoqR"
    layer: code
    from: code.fn.createForm
    to: api.forms.create
    x: { protocol: "event" }

  - kind: implements
    uuid: "mqtXIUh0"
    layer: code
    from: code.fn.getForm
    to: api.forms.get
    x: { protocol: "event" }

  - kind: implements
    uuid: "oQFPfVE4"
    layer: code
    from: code.fn.updateForm
    to: api.forms.update
    x: { protocol: "event" }

  - kind: implements
    uuid: "YU6UgNUO"
    layer: code
    from: code.fn.publishForm
    to: api.forms.publish
    x: { protocol: "event" }

  - kind: implements
    uuid: "mm7NEvT4"
    layer: code
    from: code.fn.createSubmission
    to: api.submissions.create
    x: { protocol: "event" }

  - kind: implements
    uuid: "hjHR7eF8"
    layer: code
    from: code.fn.listSubmissions
    to: api.submissions.list
    x: { protocol: "event" }

  - kind: implements
    uuid: "JxzvAk37"
    layer: code
    from: code.fn.getSubmission
    to: api.submissions.get
    x: { protocol: "event" }

  - kind: implements
    uuid: "PYn7X8X2"
    layer: code
    from: code.fn.exportSubmissions
    to: api.submissions.export
    x: { protocol: "event" }

  - kind: implements
    uuid: "jtrpH3vF"
    layer: code
    from: code.fn.getEmbedForm
    to: api.forms.embed
    x: { protocol: "event" }

  - kind: implements
    uuid: "UiCr7rOd"
    layer: code
    from: code.fn.uploadFile
    to: api.files.upload
    x: { protocol: "event" }

  - kind: implements
    uuid: "Z6DH8bRP"
    layer: code
    from: code.fn.deliverWebhook
    to: api.webhooks.manage
    x: { protocol: "event" }

  - kind: implements
    uuid: "Mfd5Ospo"
    layer: code
    from: code.fn.handleCheckout
    to: api.billing.checkout
    x: { protocol: "event" }

  # ── Code functions → UI screens (implements) ──
  - kind: implements
    uuid: "0i0Rzlsd"
    layer: code
    from: code.fn.FormEditor
    to: ui.form-editor
    x: { protocol: "event" }

  - kind: implements
    uuid: "yGdm7X4p"
    layer: code
    from: code.fn.FormRenderer
    to: ui.form-preview
    x: { protocol: "event" }

  - kind: implements
    uuid: "rmEdZdK1"
    layer: code
    from: code.fn.EmbedWidget
    to: aws.cloudfront
    x:
      protocol: "event"
      docs: { description: "Embed SDK widget loaded and served via CloudFront CDN" }

  # ── Code references shared library ──
  - kind: references
    uuid: "cbB1pxwR"
    layer: code
    from: code.frontend
    to: code.shared
    x:
      docs: { description: "Frontend imports shared types, Zod schemas, and utility functions" }

  - kind: references
    uuid: "zChFnzAo"
    layer: code
    from: code.api
    to: code.shared
    x:
      docs: { description: "Backend imports shared types, Zod schemas, and utility functions" }

  - kind: references
    uuid: "jIKgiXBl"
    layer: code
    from: code.embed-sdk
    to: code.shared
    x:
      docs: { description: "Embed SDK imports shared form types for rendering" }

  # ── Ops: Monitoring ──
  - kind: emits
    uuid: "pr9GMOZi"
    layer: ops
    from: container.api-gateway
    to: ops.cloudwatch
    x:
      protocol: "event"
      docs: { description: "All containers emit structured JSON logs to CloudWatch" }

  - kind: emits
    uuid: "zubdpW9V"
    layer: ops
    from: container.form-svc
    to: ops.cloudwatch
    x: { protocol: "event" }

  - kind: emits
    uuid: "BhIuoGPR"
    layer: ops
    from: container.submission-svc
    to: ops.cloudwatch
    x: { protocol: "event" }

  - kind: emits
    uuid: "A3JKqbWw"
    layer: ops
    from: container.embed-svc
    to: ops.cloudwatch
    x: { protocol: "event" }

  - kind: emits
    uuid: "23Wm8XGw"
    layer: ops
    from: container.worker
    to: ops.cloudwatch
    x: { protocol: "event" }

  - kind: calls
    uuid: "SO5h8GSa"
    layer: ops
    from: ops.alerts
    to: ops.cloudwatch
    x:
      protocol: "event"
      docs: { description: "CloudWatch Alarms monitor metrics and trigger SNS notifications to #platform-oncall" }

views:
  - id: view.form-creator-journey
    uuid: "Lf9WXWL4"
    name: "Form Creator Journey"
    description: "End-to-end flow from form creator login through form building to submission review."
    include:
      nodes:
        - actor.form-creator
        - ui.app-shell
        - ui.login
        - ui.dashboard
        - ui.form-editor
        - ui.form-preview
        - ui.submissions
        - ui.submission-detail
        - ui.embed
        - svc.auth
        - svc.form
        - svc.submission
        - svc.embed
      layers: ["product", "ui", "logical", "api"]
    layout: "flow"

  - id: view.embed-flow
    uuid: "VwP3Ozt1"
    name: "Embed & Submission Flow"
    description: "How form responders interact with embedded forms and submit responses."
    include:
      nodes:
        - actor.form-responder
        - aws.cloudfront
        - svc.embed
        - svc.submission
        - svc.notification
        - svc.worker
        - db.postgres
        - db.redis
        - aws.sqs.webhooks
      layers: ["product", "api", "logical", "data"]
    layout: "flow"

  - id: view.infrastructure
    uuid: "K1gOrP0j"
    name: "AWS Infrastructure"
    description: "Full AWS infrastructure view showing containers, databases, queues, and CDN."
    include:
      nodes:
        - aws.alb
        - aws.ecs-cluster
        - aws.cloudfront
        - aws.cognito
        - aws.rds
        - aws.elasticache
        - aws.s3.uploads
        - aws.s3.static
        - aws.sqs.webhooks
        - aws.sqs.exports
        - container.frontend
        - container.api-gateway
        - container.form-svc
        - container.submission-svc
        - container.embed-svc
        - container.worker
        - boundary.public
        - boundary.vpc
      layers: ["runtime", "aws"]
    layout: "flow"

  - id: view.code-traceability
    uuid: "lI5qDfhz"
    name: "Code Traceability"
    description: "Maps code functions to the API endpoints and UI screens they implement."
    include:
      nodes:
        - code.fn.handleSignup
        - code.fn.handleLogin
        - code.fn.refreshToken
        - code.fn.listForms
        - code.fn.createForm
        - code.fn.getForm
        - code.fn.updateForm
        - code.fn.publishForm
        - code.fn.createSubmission
        - code.fn.listSubmissions
        - code.fn.getSubmission
        - code.fn.exportSubmissions
        - code.fn.getEmbedForm
        - code.fn.uploadFile
        - code.fn.deliverWebhook
        - code.fn.handleCheckout
        - code.fn.FormEditor
        - code.fn.FormRenderer
        - code.fn.EmbedWidget
        - api.auth.signup
        - api.auth.login
        - api.auth.refresh
        - api.forms.list
        - api.forms.create
        - api.forms.get
        - api.forms.update
        - api.forms.publish
        - api.forms.embed
        - api.submissions.create
        - api.submissions.list
        - api.submissions.get
        - api.submissions.export
        - api.files.upload
        - api.webhooks.manage
        - api.billing.checkout
        - ui.form-editor
        - ui.form-preview
        - code.frontend
        - code.api
        - code.embed-sdk
        - code.shared
      layers: ["code", "api", "ui"]
    layout: "flow"

rules:
  - id: R001
    uuid: "4FvtQzHY"
    name: "PII datastores must have encryption at rest"
    severity: error
    match:
      node_kind: datastore
    where:
      x.security.dataClassification: "pii"
      x.security.encryptionAtRest: true
`;
