import type { ArchiGraphDocument } from '../../types/archigraph';

export interface SchemaUsage {
  nodeKindUsage: Record<string, number>;
  edgeKindUsage: Record<string, number>;
  layerUsage: Record<string, number>;
  fieldUsage: Record<string, number>;
}

/**
 * Compute how many nodes/edges reference each schema entity.
 * Pure function — call once per render and pass to tabs.
 */
export function computeSchemaUsage(document: ArchiGraphDocument | null): SchemaUsage {
  const nodeKindUsage: Record<string, number> = {};
  const edgeKindUsage: Record<string, number> = {};
  const layerUsage: Record<string, number> = {};
  const fieldUsage: Record<string, number> = {};

  if (!document) return { nodeKindUsage, edgeKindUsage, layerUsage, fieldUsage };

  for (const node of document.nodes) {
    nodeKindUsage[node.kind] = (nodeKindUsage[node.kind] || 0) + 1;
    layerUsage[node.layer] = (layerUsage[node.layer] || 0) + 1;
    countFieldUsage(node.x, fieldUsage);
  }

  for (const edge of document.edges) {
    edgeKindUsage[edge.kind] = (edgeKindUsage[edge.kind] || 0) + 1;
    if (edge.layer) {
      layerUsage[edge.layer] = (layerUsage[edge.layer] || 0) + 1;
    }
    countFieldUsage(edge.x, fieldUsage);
  }

  return { nodeKindUsage, edgeKindUsage, layerUsage, fieldUsage };
}

/**
 * Walk an `x` extension bag and increment fieldUsage for each leaf path found.
 * e.g. `{ aws: { region: "us-west-2" } }` increments `x.aws.region`.
 */
function countFieldUsage(
  x: Record<string, unknown> | undefined,
  usage: Record<string, number>,
  prefix = 'x',
): void {
  if (!x || typeof x !== 'object') return;
  for (const [key, value] of Object.entries(x)) {
    const path = `${prefix}.${key}`;
    if (value != null && typeof value === 'object' && !Array.isArray(value)) {
      countFieldUsage(value as Record<string, unknown>, usage, path);
    } else if (value != null) {
      usage[path] = (usage[path] || 0) + 1;
    }
  }
}
