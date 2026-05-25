import type { Node, Edge } from '../../types/archigraph';
import type { ResolvedSchema, ResolvedFieldDef } from '../../types/schema';

export interface FieldEntry {
  key: string;
  field: ResolvedFieldDef;
  value: unknown;
}

/**
 * Traverse a dotted path like "x.security.dataClassification" into an object.
 * Returns undefined if any segment is missing.
 */
export function getNestedValue(obj: Record<string, unknown>, dottedPath: string): unknown {
  const segments = dottedPath.split('.');
  let current: unknown = obj;
  for (const seg of segments) {
    if (current == null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[seg];
  }
  return current;
}

/**
 * Get all applicable x.* field values for a node, based on schema field definitions.
 */
export function getNodeFieldValues(node: Node, schema: ResolvedSchema): FieldEntry[] {
  const entries: FieldEntry[] = [];
  for (const [key, field] of Object.entries(schema.fields)) {
    if (!field.appliesTo.nodes) continue;
    if (field.appliesTo.nodeKinds && !field.appliesTo.nodeKinds.includes(node.kind)) continue;
    if (field.appliesTo.layers && node.layer && !field.appliesTo.layers.includes(node.layer)) continue;

    const value = getNestedValue(node as unknown as Record<string, unknown>, key);
    if (value !== undefined && value !== null && value !== '') {
      entries.push({ key, field, value });
    }
  }
  return entries;
}

/**
 * Get all applicable x.* field values for an edge, based on schema field definitions.
 */
export function getEdgeFieldValues(edge: Edge, schema: ResolvedSchema): FieldEntry[] {
  const entries: FieldEntry[] = [];
  for (const [key, field] of Object.entries(schema.fields)) {
    if (!field.appliesTo.edges) continue;
    if (field.appliesTo.edgeKinds && !field.appliesTo.edgeKinds.includes(edge.kind)) continue;
    if (field.appliesTo.layers && edge.layer && !field.appliesTo.layers.includes(edge.layer)) continue;

    const value = getNestedValue(edge as unknown as Record<string, unknown>, key);
    if (value !== undefined && value !== null && value !== '') {
      entries.push({ key, field, value });
    }
  }
  return entries;
}

/**
 * Format field entries as a markdown bullet list.
 */
export function formatFieldValues(entries: FieldEntry[]): string {
  if (entries.length === 0) return '';
  let result = '';
  for (const { field, value } of entries) {
    const displayValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
    result += `  - **${field.label}**: ${displayValue}\n`;
  }
  return result;
}

/**
 * Get edge kind IDs that match a given semantic role (e.g., 'containment', 'implementation').
 */
export function getEdgeKindsBySemantic(schema: ResolvedSchema, semantic: string): string[] {
  return Object.entries(schema.edgeKinds)
    .filter(([, def]) => def.semantic === semantic)
    .map(([id]) => id);
}
