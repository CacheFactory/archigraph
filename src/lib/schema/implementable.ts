import type { Node } from '../../types/archigraph';
import type { ResolvedSchema } from '../../types/schema';

/**
 * Determine if a node is implementable.
 *
 * Resolution order:
 * 1. If the node has an explicit `implementable` property (boolean), use it.
 * 2. Otherwise, fall back to the schema's kind-level default.
 */
export function isNodeImplementable(node: Node, schema: ResolvedSchema): boolean {
  if (typeof node.implementable === 'boolean') return node.implementable;
  return schema.nodeKinds[node.kind]?.implementable ?? false;
}
