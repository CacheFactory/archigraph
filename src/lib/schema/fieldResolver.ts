import type { ResolvedFieldDef, ResolvedSchema, FieldContext } from '../../types/schema';

/**
 * Check if a field applies to a given context (node/edge with specific kind and layer)
 */
export function fieldAppliesTo(
  field: ResolvedFieldDef,
  context: FieldContext
): boolean {
  const { entityType, kind, layer } = context;
  const appliesTo = field.appliesTo;

  // Check entity type
  if (entityType === 'node' && !appliesTo.nodes) {
    return false;
  }
  if (entityType === 'edge' && !appliesTo.edges) {
    return false;
  }

  // Check kind restriction
  if (entityType === 'node' && appliesTo.nodeKinds !== null) {
    if (kind && !appliesTo.nodeKinds.includes(kind)) {
      return false;
    }
  }
  if (entityType === 'edge' && appliesTo.edgeKinds !== null) {
    if (kind && !appliesTo.edgeKinds.includes(kind)) {
      return false;
    }
  }

  // Check layer restriction
  if (appliesTo.layers !== null) {
    if (layer && !appliesTo.layers.includes(layer)) {
      return false;
    }
  }

  return true;
}

/**
 * Get all fields that apply to a given context
 */
export function getApplicableFields(
  schema: ResolvedSchema,
  context: FieldContext
): ResolvedFieldDef[] {
  return Object.values(schema.fields).filter((field) =>
    fieldAppliesTo(field, context)
  );
}

/**
 * Group fields by their UI section
 */
export function groupFieldsBySection(
  fields: ResolvedFieldDef[]
): Map<string, ResolvedFieldDef[]> {
  const sections = new Map<string, ResolvedFieldDef[]>();

  for (const field of fields) {
    const section = field.ui.section;
    if (!sections.has(section)) {
      sections.set(section, []);
    }
    sections.get(section)!.push(field);
  }

  // Sort fields within each section by order
  for (const [, sectionFields] of sections) {
    sectionFields.sort((a, b) => a.ui.order - b.ui.order);
  }

  return sections;
}

/**
 * Get field value from an entity using dot notation path
 */
export function getFieldValue(
  entity: Record<string, unknown>,
  field: ResolvedFieldDef
): unknown {
  const path = field.path || field.key;
  return getNestedValue(entity, path);
}

/**
 * Set field value on an entity using dot notation path
 */
export function setFieldValue(
  entity: Record<string, unknown>,
  field: ResolvedFieldDef,
  value: unknown
): void {
  const path = field.path || field.key;
  setNestedValue(entity, path, value);
}

/**
 * Get a nested value using dot notation
 */
export function getNestedValue(
  obj: Record<string, unknown>,
  path: string
): unknown {
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined) {
      return undefined;
    }
    if (typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }

  return current;
}

/**
 * Set a nested value using dot notation
 */
export function setNestedValue(
  obj: Record<string, unknown>,
  path: string,
  value: unknown
): void {
  const parts = path.split('.');
  let current = obj;

  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!(part in current) || typeof current[part] !== 'object') {
      current[part] = {};
    }
    current = current[part] as Record<string, unknown>;
  }

  const lastPart = parts[parts.length - 1];
  if (value === undefined || value === '' || value === null) {
    delete current[lastPart];
  } else {
    current[lastPart] = value;
  }
}

/**
 * Get required fields for a node kind
 */
export function getRequiredFields(
  schema: ResolvedSchema,
  entityType: 'node' | 'edge',
  kind: string
): string[] {
  if (entityType === 'node') {
    return schema.validation.requiredByNodeKind?.[kind] || [];
  }
  return schema.validation.requiredByEdgeKind?.[kind] || [];
}

/**
 * Get recommended fields for a node kind
 */
export function getRecommendedFields(
  schema: ResolvedSchema,
  entityType: 'node' | 'edge',
  kind: string
): string[] {
  if (entityType === 'node') {
    return schema.validation.recommendedByNodeKind?.[kind] || [];
  }
  return schema.validation.recommendedByEdgeKind?.[kind] || [];
}
