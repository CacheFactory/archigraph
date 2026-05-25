import type {
  ArchiGraphSchema,
  ResolvedSchema,
  ResolvedSchemaMeta,
  ResolvedLayerDef,
  ResolvedKindDef,
  ResolvedFieldDef,
  ResolvedKindUI,
  ResolvedFieldUI,
  ResolvedAppliesTo,
  ResolvedLayerUI,
} from '../../types/schema';
import type { LayerDef, KindDef, FieldDef } from '../../types/archigraph';

// Widget type mapping (duplicated here to avoid circular imports)
const widgetTypeMap: Record<string, string> = {
  string: 'text',
  number: 'number',
  integer: 'number',
  boolean: 'checkbox',
  object: 'json',
  array: 'tags',
};

/**
 * Resolve a schema by filling in defaults
 */
export function resolveSchema(schema: ArchiGraphSchema): ResolvedSchema {
  const resolved: ResolvedSchema = {
    schemaVersion: schema.schemaVersion,
    meta: resolveMetadata(schema.meta),
    layers: {},
    nodeKinds: {},
    edgeKinds: {},
    connectionRules: schema.connectionRules || {},
    fields: {},
    validation: {
      requiredByNodeKind: { ...schema.validation?.requiredByNodeKind },
      requiredByEdgeKind: { ...schema.validation?.requiredByEdgeKind },
      recommendedByNodeKind: { ...schema.validation?.recommendedByNodeKind },
      recommendedByEdgeKind: { ...schema.validation?.recommendedByEdgeKind },
    },
    schemas: {
      node: schema.schemas?.node,
      edge: schema.schemas?.edge,
      nodesByKind: { ...schema.schemas?.nodesByKind },
      edgesByKind: { ...schema.schemas?.edgesByKind },
      document: schema.schemas?.document,
    },
    forms: {
      nodesByKind: { ...schema.forms?.nodesByKind },
      edgesByKind: { ...schema.forms?.edgesByKind },
    },
    aiPrompt: schema.aiPrompt || '',
  };

  // Resolve layers
  for (const [id, def] of Object.entries(schema.layers)) {
    resolved.layers[id] = resolveLayerDef(id, def as LayerDef);
  }

  // Resolve node kinds
  for (const [id, def] of Object.entries(schema.nodeKinds)) {
    resolved.nodeKinds[id] = resolveKindDef(id, def as KindDef, 'node');
  }

  // Resolve edge kinds
  for (const [id, def] of Object.entries(schema.edgeKinds)) {
    resolved.edgeKinds[id] = resolveKindDef(id, def as KindDef, 'edge');
  }

  // Resolve fields
  if (schema.fields) {
    for (const [key, def] of Object.entries(schema.fields)) {
      resolved.fields[key] = resolveFieldDef(key, def);
    }
  }

  return resolved;
}

function resolveMetadata(meta?: ArchiGraphSchema['meta']): ResolvedSchemaMeta {
  return {
    name: meta?.name || 'ArchiGraph Schema',
    description: meta?.description || '',
    version: meta?.version || '0.0.0',
    customer: meta?.customer || 'default',
  };
}

function resolveLayerDef(id: string, def: LayerDef): ResolvedLayerDef {
  const ui = def.ui as Record<string, unknown> | undefined;

  const resolvedUI: ResolvedLayerUI = {
    color: (ui?.color as string) || '#666666',
    ...ui,
  };

  return {
    id,
    label: def.label || formatLabel(id),
    description: def.description,
    order: def.order || 0,
    defaultVisible: def.defaultVisible !== false,
    ui: resolvedUI,
  };
}

function resolveKindDef(
  id: string,
  def: KindDef,
  type: 'node' | 'edge'
): ResolvedKindDef {
  const ui = def.ui;

  // Generic fallback color - schema should define all colors
  const fallbackColor = '#666666';

  const resolvedUI: ResolvedKindUI = {
    shape: ui?.shape || (type === 'node' ? 'ellipse' : 'bezier'),
    color: ui?.color || fallbackColor,
    icon: ui?.icon,
    supportsPromptGeneration: ui?.supportsPromptGeneration as boolean | undefined,
  };

  return {
    id,
    label: def.label || formatLabel(id),
    description: def.description,
    defaultVisible: def.defaultVisible !== false,
    recursive: def.recursive === true,
    implementable: def.implementable === true,
    buildPrompt: def.buildPrompt || '',
    semantic: def.semantic || '',
    ui: resolvedUI,
  };
}

function resolveFieldDef(key: string, def: FieldDef): ResolvedFieldDef {
  const widget = def.ui?.widget || widgetTypeMap[def.type] || 'text';

  const resolvedAppliesTo: ResolvedAppliesTo = {
    nodes: def.appliesTo?.nodes !== false,
    edges: def.appliesTo?.edges !== false,
    nodeKinds: def.appliesTo?.nodeKinds || null,
    edgeKinds: def.appliesTo?.edgeKinds || null,
    layers: def.appliesTo?.layers || null,
  };

  const resolvedUI: ResolvedFieldUI = {
    widget,
    section: def.ui?.section || 'General',
    order: def.ui?.order || 0,
    ...def.ui,
  };

  return {
    ...def,
    key,
    label: def.label || formatLabel(key),
    required: def.required || false,
    readOnly: def.readOnly || false,
    appliesTo: resolvedAppliesTo,
    ui: resolvedUI,
  };
}

function formatLabel(id: string): string {
  // Convert snake_case or dot.notation to Title Case
  return id
    .split(/[._-]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/**
 * Get sorted layers for display
 */
export function getSortedLayers(
  schema: ResolvedSchema
): ResolvedLayerDef[] {
  return Object.values(schema.layers).sort((a, b) => a.order - b.order);
}

/**
 * Get sorted node kinds for display
 */
export function getSortedNodeKinds(
  schema: ResolvedSchema
): ResolvedKindDef[] {
  return Object.values(schema.nodeKinds).sort((a, b) =>
    a.label.localeCompare(b.label)
  );
}

/**
 * Get sorted edge kinds for display
 */
export function getSortedEdgeKinds(
  schema: ResolvedSchema
): ResolvedKindDef[] {
  return Object.values(schema.edgeKinds).sort((a, b) =>
    a.label.localeCompare(b.label)
  );
}
