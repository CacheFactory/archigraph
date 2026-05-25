import * as yaml from 'js-yaml';
import { generateUid } from '../uid';

export interface EditOperation {
  op: 'set' | 'add' | 'remove';
  path: string;
  value?: unknown;
}

export interface ApplyResult {
  yaml: string;
  applied: number;
  errors: string[];
}

type PathSegment = string | { filters: Record<string, string> } | { index: number };

/**
 * Apply a list of setIn operations to a YAML string.
 * Returns the updated YAML and a report of what succeeded/failed.
 */
export function applyOperations(rawYaml: string, operations: EditOperation[]): ApplyResult {
  let doc: Record<string, unknown>;
  try {
    doc = yaml.load(rawYaml) as Record<string, unknown>;
    if (!doc || typeof doc !== 'object') {
      return { yaml: rawYaml, applied: 0, errors: ['Failed to parse YAML as object'] };
    }
  } catch (err) {
    return { yaml: rawYaml, applied: 0, errors: [`YAML parse error: ${(err as Error).message}`] };
  }

  const errors: string[] = [];
  let applied = 0;

  for (const op of operations) {
    try {
      const result = applyOne(doc, op);
      if (result) {
        errors.push(`${op.op} "${op.path}": ${result}`);
      } else {
        applied++;
      }
    } catch (err) {
      errors.push(`${op.op} "${op.path}": ${(err as Error).message}`);
    }
  }

  const newYaml = yaml.dump(doc, {
    indent: 2,
    lineWidth: 120,
    noRefs: true,
    sortKeys: false,
    quotingType: '"',
    forceQuotes: false,
  });

  return { yaml: newYaml, applied, errors };
}

/**
 * Apply a single operation. Returns null on success, or an error string.
 */
function applyOne(doc: Record<string, unknown>, op: EditOperation): string | null {
  const segments = parsePath(op.path);
  if (segments.length === 0) return 'Empty path';

  switch (op.op) {
    case 'set':
      return doSet(doc, segments, op.value);
    case 'add':
      return doAdd(doc, segments, op.value);
    case 'remove':
      return doRemove(doc, segments);
    default:
      return `Unknown operation: ${op.op}`;
  }
}

/**
 * Set a value at the given path. Creates intermediate objects as needed.
 */
function doSet(root: unknown, segments: PathSegment[], value: unknown): string | null {
  const { parent, key, error } = navigateTo(root, segments, true);
  if (error) return error;

  if (Array.isArray(parent) && typeof key === 'number') {
    if (typeof value === 'object' && value !== null) {
      // Merge into existing array item
      parent[key] = { ...(parent[key] as Record<string, unknown>), ...(value as Record<string, unknown>) };
    } else {
      parent[key] = value;
    }
  } else if (typeof parent === 'object' && parent !== null) {
    (parent as Record<string, unknown>)[key as string] = value;
  } else {
    return 'Cannot set on non-object';
  }

  return null;
}

/**
 * Add (append) a value to an array at the given path.
 * Auto-assigns a uuid if the value is an object being added to 'nodes' or 'edges'.
 */
function doAdd(root: unknown, segments: PathSegment[], value: unknown): string | null {
  if (value === undefined) return 'add operation requires a value';

  const { parent, key, error } = navigateTo(root, segments, false);
  if (error) return error;

  // Auto-assign uuid for nodes and edges
  const pathKey = segments.length === 1 && typeof segments[0] === 'string' ? segments[0] : null;
  if ((pathKey === 'nodes' || pathKey === 'edges') && typeof value === 'object' && value !== null && !(value as Record<string, unknown>).uuid) {
    (value as Record<string, unknown>).uuid = generateUid();
  }

  // The target should be an array
  const target = (parent as Record<string, unknown>)[key as string];
  if (!Array.isArray(target)) {
    // If it doesn't exist yet, create it as an array
    if (target === undefined || target === null) {
      (parent as Record<string, unknown>)[key as string] = [value];
      return null;
    }
    return `Path "${segments.map(segToString).join('.')}" is not an array`;
  }

  target.push(value);
  return null;
}

/**
 * Remove a value. If path ends with a filter selector, removes the matching
 * item from the array. Otherwise deletes the key from the parent object.
 *
 * Removes are idempotent: if the item doesn't exist, it's a silent no-op.
 * When removing a node, connected edges are automatically cascade-deleted.
 */
function doRemove(root: unknown, segments: PathSegment[]): string | null {
  const lastSeg = segments[segments.length - 1];

  if (typeof lastSeg === 'object' && ('filters' in lastSeg || 'index' in lastSeg)) {
    // Remove array item by filter or index — navigate to the array (parent of the selector)
    const arraySegments = segments.slice(0, -1);

    if (arraySegments.length === 0) {
      return 'Cannot remove from root';
    }

    const { parent: arrParent, key: arrKey, error: arrErr } = navigateTo(root, arraySegments, false);
    if (arrErr) return arrErr;
    const array = (arrParent as Record<string, unknown>)[arrKey as string];

    if (!Array.isArray(array)) return 'Target is not an array';

    if ('index' in lastSeg) {
      if (lastSeg.index < 0 || lastSeg.index >= array.length) return null; // idempotent
      array.splice(lastSeg.index, 1);
    } else {
      const idx = findInArray(array, lastSeg.filters);
      if (idx === -1) return null; // idempotent — item already gone
      const removed = array[idx] as Record<string, unknown> | undefined;
      array.splice(idx, 1);

      // Cascade: when removing a node, also remove all edges referencing it
      const isNodeRemoval = arraySegments.length === 1 && arraySegments[0] === 'nodes';
      if (isNodeRemoval && removed && typeof removed.id === 'string') {
        cascadeRemoveEdges(root as Record<string, unknown>, removed.id as string);
      }
    }
    return null;
  }

  // Remove object key
  const parentSegments = segments.slice(0, -1);
  let parent: unknown;

  if (parentSegments.length === 0) {
    parent = root;
  } else {
    const { parent: p, key: k, error: e } = navigateTo(root, parentSegments, false);
    if (e) return e;
    parent = (p as Record<string, unknown>)[k as string];
    if (parent === undefined) {
      // Navigate to the parent of the last-but-one segment
      const nav = navigateTo(root, segments.slice(0, -1), false);
      if (nav.error) return nav.error;
      parent = Array.isArray(nav.parent) ? (nav.parent as unknown[])[nav.key as number] : (nav.parent as Record<string, unknown>)[nav.key as string];
    }
  }

  if (typeof parent !== 'object' || parent === null) return 'Parent is not an object';

  const key = lastSeg as string;
  if (Array.isArray(parent)) return 'Cannot delete key from array, use a filter';
  delete (parent as Record<string, unknown>)[key];
  return null;
}

/**
 * When a node is removed, cascade-delete all edges whose `from` or `to`
 * matches the removed node's `id`.
 */
function cascadeRemoveEdges(root: Record<string, unknown>, nodeId: string): void {
  const edges = root.edges;
  if (!Array.isArray(edges)) return;
  for (let i = edges.length - 1; i >= 0; i--) {
    const edge = edges[i] as Record<string, unknown>;
    if (edge.from === nodeId || edge.to === nodeId) {
      edges.splice(i, 1);
    }
  }
}

/**
 * Navigate to the parent and key of the target location.
 * If `createIntermediate` is true, creates missing objects along the way.
 */
function navigateTo(
  root: unknown,
  segments: PathSegment[],
  createIntermediate: boolean,
): { parent: unknown; key: string | number; error?: string } {
  if (segments.length === 0) {
    return { parent: null, key: '', error: 'Empty path' };
  }

  if (segments.length === 1) {
    const seg = segments[0];
    if (typeof seg === 'string') {
      return { parent: root, key: seg };
    } else if ('index' in seg) {
      if (!Array.isArray(root)) return { parent: null, key: '', error: 'Root is not an array for index access' };
      if (seg.index < 0 || seg.index >= root.length) return { parent: null, key: '', error: `Array index ${seg.index} out of bounds (length ${root.length})` };
      return { parent: root, key: seg.index };
    } else {
      // Filter on root — root must be array
      if (!Array.isArray(root)) return { parent: null, key: '', error: 'Root is not an array for filter' };
      const idx = findInArray(root, seg.filters);
      if (idx === -1) return { parent: null, key: '', error: `No item matching ${JSON.stringify(seg.filters)}` };
      return { parent: root, key: idx };
    }
  }

  let current = root;

  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i];

    if (typeof seg === 'string') {
      if (typeof current !== 'object' || current === null) {
        return { parent: null, key: '', error: `Cannot navigate into non-object at "${seg}"` };
      }
      let next = (current as Record<string, unknown>)[seg];
      if ((next === undefined || next === null) && createIntermediate) {
        // Check if next segment is a filter/index (means we need an array) or string (object)
        const nextSeg = segments[i + 1];
        if (typeof nextSeg === 'object' && ('filters' in nextSeg || 'index' in nextSeg)) {
          next = [];
        } else {
          next = {};
        }
        (current as Record<string, unknown>)[seg] = next;
      }
      if (next === undefined || next === null) {
        return { parent: null, key: '', error: `Path segment "${seg}" not found` };
      }
      current = next;
    } else if ('index' in seg) {
      // Numeric index
      if (!Array.isArray(current)) {
        return { parent: null, key: '', error: `Expected array for index at segment ${i}` };
      }
      if (seg.index < 0 || seg.index >= current.length) {
        return { parent: null, key: '', error: `Array index ${seg.index} out of bounds (length ${current.length})` };
      }
      current = current[seg.index];
    } else {
      // Filter selector
      if (!Array.isArray(current)) {
        return { parent: null, key: '', error: `Expected array for filter at segment ${i}` };
      }
      const idx = findInArray(current, seg.filters);
      if (idx === -1) {
        return { parent: null, key: '', error: `No item matching ${JSON.stringify(seg.filters)}` };
      }
      current = current[idx];
    }
  }

  const lastSeg = segments[segments.length - 1];
  if (typeof lastSeg === 'string') {
    return { parent: current, key: lastSeg };
  } else if ('index' in lastSeg) {
    if (!Array.isArray(current)) {
      return { parent: null, key: '', error: 'Expected array for final index selector' };
    }
    if (lastSeg.index < 0 || lastSeg.index >= current.length) {
      return { parent: null, key: '', error: `Array index ${lastSeg.index} out of bounds (length ${current.length})` };
    }
    return { parent: current, key: lastSeg.index };
  } else {
    if (!Array.isArray(current)) {
      return { parent: null, key: '', error: 'Expected array for final filter selector' };
    }
    const idx = findInArray(current, lastSeg.filters);
    if (idx === -1) {
      return { parent: null, key: '', error: `No item matching ${JSON.stringify(lastSeg.filters)}` };
    }
    return { parent: current, key: idx };
  }
}

/**
 * Find an item in an array by matching filters against its properties.
 */
function findInArray(arr: unknown[], filters: Record<string, string>): number {
  return arr.findIndex((item) => {
    if (typeof item !== 'object' || item === null) return false;
    const obj = item as Record<string, unknown>;
    return Object.entries(filters).every(([key, value]) => String(obj[key]) === value);
  });
}

/**
 * Parse a path string into segments.
 *
 * Examples:
 *   "meta.system"                               → ["meta", "system"]
 *   "nodes[id=actor.end_user].name"             → ["nodes", {filters:{id:"actor.end_user"}}, "name"]
 *   "edges[from=a,to=b,kind=uses].x.protocol"  → ["edges", {filters:{from:"a",to:"b",kind:"uses"}}, "x", "protocol"]
 *   'fields["x.aws.region"].label'              → ["fields", "x.aws.region", "label"]
 */
function parsePath(path: string): PathSegment[] {
  const segments: PathSegment[] = [];
  let i = 0;

  while (i < path.length) {
    if (path[i] === '.') {
      i++; // skip separator
      continue;
    }

    if (path[i] === '[') {
      const end = findClosingBracket(path, i);
      if (end === -1) throw new Error(`Unclosed bracket in path: ${path}`);
      const inner = path.substring(i + 1, end);

      if (inner.startsWith('"') && inner.endsWith('"')) {
        // Quoted key — treat as plain string segment
        segments.push(inner.slice(1, -1));
      } else if (/^\d+$/.test(inner.trim())) {
        // Numeric index — treat as array index
        segments.push({ index: parseInt(inner.trim(), 10) });
      } else {
        // Filter selector: id=value or from=x,to=y,kind=z
        const filters: Record<string, string> = {};
        for (const part of inner.split(',')) {
          const eqIdx = part.indexOf('=');
          if (eqIdx === -1) throw new Error(`Invalid filter syntax: ${part}`);
          filters[part.substring(0, eqIdx).trim()] = part.substring(eqIdx + 1).trim();
        }
        segments.push({ filters });
      }

      i = end + 1;
    } else {
      // Regular key — read until '.', '[', or end
      let end = i;
      while (end < path.length && path[end] !== '.' && path[end] !== '[') {
        end++;
      }
      segments.push(path.substring(i, end));
      i = end;
    }
  }

  return segments;
}

function findClosingBracket(s: string, openPos: number): number {
  let depth = 0;
  for (let i = openPos; i < s.length; i++) {
    if (s[i] === '[') depth++;
    if (s[i] === ']') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function segToString(seg: PathSegment): string {
  if (typeof seg === 'string') return seg;
  if ('index' in seg) return `[${seg.index}]`;
  return `[${Object.entries(seg.filters).map(([k, v]) => `${k}=${v}`).join(',')}]`;
}
