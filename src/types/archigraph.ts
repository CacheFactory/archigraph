// ArchiGraph 0.3 Core Types

export interface ArchiGraphDocument {
  archigraph: string; // Version string, e.g., "0.3"
  meta?: DocumentMeta;
  profile?: Profile;
  nodes: Node[];
  edges: Edge[];
  views?: View[];
  rules?: Rule[];
}

export interface DocumentMeta {
  system?: string;
  description?: string;
  environment?: string[];
  tags?: string[];
  owners?: Owner[];
}

export interface Owner {
  id: string;
  name?: string;
  contact?: string;
}

// Node definition
export interface Node {
  id: string;
  uuid?: string;
  kind: string;
  layer: string;
  name?: string;
  type?: string;
  owners?: string[] | Owner[];
  tags?: string[];
  properties?: Record<string, unknown>;
  locator?: Locator;
  links?: Record<string, string>;
  implementable?: boolean; // Override schema-level implementable default for this node
  x?: Record<string, unknown>; // Extension bag for custom fields
  [key: string]: unknown;
}

export interface Locator {
  uri?: string;
  path?: string;
  line_start?: number;
  line_end?: number;
  symbol?: string;
}

// Edge definition
export interface Edge {
  uuid?: string;
  kind: string;
  from: string;
  to: string;
  layer?: string;
  type?: string;
  tags?: string[];
  semantics?: EdgeSemantics;
  data?: EdgeData;
  x?: Record<string, unknown>; // Extension bag for custom fields
  [key: string]: unknown;
}

export interface EdgeSemantics {
  action?: string;
  operation?: string;
  description?: string;
}

export interface EdgeData {
  fields?: string[];
  request?: Record<string, unknown>;
  response?: Record<string, unknown>;
  query?: string;
  queries?: string[];
  returns?: string[];
  key?: string;
  value?: unknown;
  ttl?: string;
  [key: string]: unknown;
}

// View definition
export interface View {
  id: string;
  name: string;
  description?: string;
  include?: ViewInclude;
  exclude?: ViewInclude;
  layout?: string;
}

export interface ViewInclude {
  nodes?: string[];
  edges?: string[];
  layers?: string[];
  kinds?: string[];
  tags?: string[];
}

// Rule definition
export interface Rule {
  id: string;
  name: string;
  description?: string;
  severity: 'error' | 'warning' | 'info';
  match: RuleMatch;
  where?: Record<string, unknown>;
}

export interface RuleMatch {
  node_kind?: string;
  edge_kind?: string;
  layer?: string;
}

// Profile types (also in profile.ts but needed here for document)
export interface Profile {
  version?: string;
  customer?: string;
  description?: string;
  schemaUri?: string;
  layers: Record<string, LayerDef>;
  nodeKinds?: Record<string, KindDef>;
  edgeKinds?: Record<string, KindDef>;
  fields?: Record<string, FieldDef>;
  validation?: ValidationHints;
  schemas?: SchemaBundle;
  forms?: FormHints;
  ui?: Record<string, unknown>;
}

export interface LayerDef {
  label?: string;
  description?: string;
  order?: number;
  defaultVisible?: boolean;
  ui?: Record<string, unknown>;
}

export interface KindDef {
  label?: string;
  description?: string;
  defaultVisible?: boolean;
  recursive?: boolean;
  implementable?: boolean;
  buildPrompt?: string;
  semantic?: string; // 'containment' | 'implementation'
  ui?: KindUI;
}

export interface KindUI {
  shape?: string;
  icon?: string;
  color?: string;
  [key: string]: unknown;
}

export interface FieldDef {
  type: 'string' | 'number' | 'integer' | 'boolean' | 'object' | 'array';
  label?: string;
  description?: string;
  required?: boolean;
  readOnly?: boolean;
  default?: unknown;
  enum?: unknown[];
  format?: string;
  items?: FieldDef;
  properties?: Record<string, FieldDef>;
  path?: string;
  appliesTo?: AppliesTo;
  ui?: FieldUI;
}

export interface AppliesTo {
  nodes?: boolean;
  edges?: boolean;
  nodeKinds?: string[];
  edgeKinds?: string[];
  layers?: string[];
}

export interface FieldUI {
  widget?: string;
  section?: string;
  order?: number;
  [key: string]: unknown;
}

export interface ValidationHints {
  requiredByNodeKind?: Record<string, string[]>;
  requiredByEdgeKind?: Record<string, string[]>;
  recommendedByNodeKind?: Record<string, string[]>;
  recommendedByEdgeKind?: Record<string, string[]>;
}

export interface SchemaBundle {
  node?: Record<string, unknown>;
  edge?: Record<string, unknown>;
  nodesByKind?: Record<string, Record<string, unknown>>;
  edgesByKind?: Record<string, Record<string, unknown>>;
  document?: Record<string, unknown>;
}

export interface FormHints {
  nodesByKind?: Record<string, FormLayout>;
  edgesByKind?: Record<string, FormLayout>;
}

export interface FormLayout {
  title?: string;
  sections?: FormSection[];
}

export interface FormSection {
  title: string;
  description?: string;
  fields: string[];
}

// Rule violation result
export interface RuleViolation {
  ruleId: string;
  ruleName: string;
  severity: 'error' | 'warning' | 'info';
  entityType: 'node' | 'edge';
  entityId: string;
  message: string;
}

// Validation error
export interface ValidationError {
  path: string;
  message: string;
  field?: string;
  entityType: 'node' | 'edge';
  entityId: string;
  severity: 'error' | 'warning';
}
