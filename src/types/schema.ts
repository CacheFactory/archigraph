// Schema types for ArchiGraph schema definition (separate from document data)

import type {
  LayerDef,
  KindDef,
  FieldDef,
  ValidationHints,
  SchemaBundle,
  FormHints,
  FormLayout,
} from './archigraph';

// Re-export base types for convenience
export type {
  LayerDef,
  KindDef,
  FieldDef,
  ValidationHints,
  SchemaBundle,
  FormHints,
  FormLayout,
};

/**
 * ArchiGraph Schema - defines the structure of architecture documents
 * This is stored in a separate YAML file from the data
 */
export interface ArchiGraphSchema {
  schemaVersion: string;
  meta?: SchemaMeta;
  layers: Record<string, LayerDef>;
  nodeKinds: Record<string, KindDef>;
  edgeKinds: Record<string, KindDef>;
  connectionRules?: ConnectionRules;
  fields?: Record<string, FieldDef>;
  validation?: ValidationHints;
  schemas?: SchemaBundle;
  forms?: FormHints;
  ui?: Record<string, unknown>;
  /** Free-form prompt injected into the AI architecture editor system message */
  aiPrompt?: string;
}

/**
 * Schema metadata
 */
export interface SchemaMeta {
  name?: string;
  description?: string;
  version?: string;
  customer?: string;
}

/**
 * Connection rules define which edge kinds can connect which node kinds
 */
export interface ConnectionRules {
  [edgeKind: string]: ConnectionRule[];
}

/**
 * A single connection rule
 */
export interface ConnectionRule {
  from: string[]; // Node kinds that can be source
  to: string[]; // Node kinds that can be target
}

/**
 * Resolved schema with all defaults filled in
 */
export interface ResolvedSchema {
  schemaVersion: string;
  meta: ResolvedSchemaMeta;
  layers: Record<string, ResolvedLayerDef>;
  nodeKinds: Record<string, ResolvedKindDef>;
  edgeKinds: Record<string, ResolvedKindDef>;
  connectionRules: ConnectionRules;
  fields: Record<string, ResolvedFieldDef>;
  validation: ValidationHints;
  schemas: SchemaBundle;
  forms: {
    nodesByKind: Record<string, FormLayout>;
    edgesByKind: Record<string, FormLayout>;
  };
  /** Free-form prompt injected into the AI architecture editor system message */
  aiPrompt: string;
}

export interface ResolvedSchemaMeta {
  name: string;
  description: string;
  version: string;
  customer: string;
}

export interface ResolvedLayerDef extends LayerDef {
  id: string;
  label: string;
  order: number;
  defaultVisible: boolean;
  ui: ResolvedLayerUI;
}

export interface ResolvedLayerUI {
  color: string;
  [key: string]: unknown;
}

export interface ResolvedKindDef extends KindDef {
  id: string;
  label: string;
  defaultVisible: boolean;
  recursive: boolean;
  implementable: boolean;
  buildPrompt: string;
  semantic: string;
  ui: ResolvedKindUI;
}

export interface ResolvedKindUI {
  shape: string;
  color: string;
  icon?: string;
  /** Whether this node kind supports generating implementation prompts */
  supportsPromptGeneration?: boolean;
  [key: string]: unknown;
}

export interface ResolvedFieldDef extends Omit<FieldDef, 'appliesTo'> {
  key: string;
  label: string;
  required: boolean;
  readOnly: boolean;
  appliesTo: ResolvedAppliesTo;
  ui: ResolvedFieldUI;
}

export interface ResolvedAppliesTo {
  nodes: boolean;
  edges: boolean;
  nodeKinds: string[] | null; // null means all
  edgeKinds: string[] | null; // null means all
  layers: string[] | null; // null means all
}

export interface ResolvedFieldUI {
  widget: string;
  section: string;
  order: number;
  [key: string]: unknown;
}

/**
 * Field applicability context
 */
export interface FieldContext {
  entityType: 'node' | 'edge';
  kind?: string;
  layer?: string;
}

/**
 * Widget type mapping from field type to default widget
 */
export const WIDGET_TYPE_MAP: Record<string, string> = {
  string: 'text',
  number: 'number',
  integer: 'number',
  boolean: 'checkbox',
  object: 'json',
  array: 'tags',
};

/**
 * Available widget types for schema fields
 *
 * Basic:
 * - text: Single-line text input
 * - textarea: Multi-line text input (long-text)
 * - number: Numeric input with validation
 * - checkbox: Boolean toggle
 * - select: Dropdown selection (requires enum)
 * - tags: Array of strings with tag-style editing
 *
 * Rich content:
 * - json: JSON editor with syntax validation
 * - code: Code editor with monospace font
 * - markdown: Markdown editor with preview toggle
 *
 * URLs and media:
 * - url: URL input with validation and external link
 * - image: Image URL with preview
 *
 * Dates and time:
 * - date: Date picker (YYYY-MM-DD)
 * - datetime: Date and time picker
 * - duration: Duration input with presets (e.g., "5m", "1h", "7d")
 *
 * Special:
 * - color: Color picker with hex input
 * - reference: Reference to another node/edge in the document
 */
export const WIDGET_TYPES = [
  'text',
  'textarea',
  'number',
  'checkbox',
  'select',
  'tags',
  'json',
  'code',
  'markdown',
  'url',
  'image',
  'date',
  'datetime',
  'duration',
  'color',
  'reference',
] as const;

export type WidgetType = (typeof WIDGET_TYPES)[number];

/**
 * Default Cytoscape shape mapping
 */
export const CYTOSCAPE_SHAPES: Record<string, string> = {
  ellipse: 'ellipse',
  'round-rectangle': 'round-rectangle',
  rectangle: 'rectangle',
  diamond: 'diamond',
  hexagon: 'hexagon',
  'round-tag': 'round-tag',
  tag: 'tag',
  octagon: 'octagon',
  star: 'star',
  triangle: 'triangle',
  vee: 'vee',
  barrel: 'barrel',
};
