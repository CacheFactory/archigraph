import { useState, useMemo } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import yaml from 'js-yaml';
import { Dialog } from '../crud/Dialog';
import type { ChatToolUse } from '../../stores/chatStore';

// --- Diff types ---

interface PropertyDiff {
  key: string;
  oldValue?: unknown;
  newValue?: unknown;
}

interface EntityDiff {
  type: 'added' | 'removed' | 'modified';
  label: string;
  subtitle: string;
  properties: PropertyDiff[];
}

interface SectionDiff {
  title: string;
  entities: EntityDiff[];
}

interface StructuredDiff {
  sections: SectionDiff[];
  stats: { added: number; modified: number; removed: number };
}

// --- Diff engine ---

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null) return a == b;
  if (typeof a !== typeof b) return false;
  if (typeof a !== 'object') return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

function diffProperties(
  oldObj: Record<string, unknown>,
  newObj: Record<string, unknown>,
  skipKeys: Set<string>,
): PropertyDiff[] {
  const diffs: PropertyDiff[] = [];
  const allKeys = new Set([...Object.keys(oldObj), ...Object.keys(newObj)]);

  for (const key of allKeys) {
    if (skipKeys.has(key)) continue;
    const oldVal = oldObj[key];
    const newVal = newObj[key];

    if (key === 'x' && typeof oldVal === 'object' && typeof newVal === 'object' && oldVal && newVal) {
      // Drill one level into x.* extensions
      const oldX = oldVal as Record<string, unknown>;
      const newX = newVal as Record<string, unknown>;
      const xKeys = new Set([...Object.keys(oldX), ...Object.keys(newX)]);
      for (const xk of xKeys) {
        if (!deepEqual(oldX[xk], newX[xk])) {
          diffs.push({ key: `x.${xk}`, oldValue: oldX[xk], newValue: newX[xk] });
        }
      }
    } else if (
      key !== 'x' &&
      typeof oldVal === 'object' && typeof newVal === 'object' &&
      oldVal && newVal && !Array.isArray(oldVal) && !Array.isArray(newVal)
    ) {
      // Drill one level into other objects (semantics, data, locator, links, properties)
      const oldSub = oldVal as Record<string, unknown>;
      const newSub = newVal as Record<string, unknown>;
      const subKeys = new Set([...Object.keys(oldSub), ...Object.keys(newSub)]);
      for (const sk of subKeys) {
        if (!deepEqual(oldSub[sk], newSub[sk])) {
          diffs.push({ key: `${key}.${sk}`, oldValue: oldSub[sk], newValue: newSub[sk] });
        }
      }
    } else if (!deepEqual(oldVal, newVal)) {
      diffs.push({ key, oldValue: oldVal, newValue: newVal });
    }
  }

  return diffs;
}

function allProperties(obj: Record<string, unknown>, skipKeys: Set<string>): PropertyDiff[] {
  const props: PropertyDiff[] = [];
  for (const key of Object.keys(obj)) {
    if (skipKeys.has(key)) continue;
    const val = obj[key];

    if (key === 'x' && typeof val === 'object' && val && !Array.isArray(val)) {
      const xObj = val as Record<string, unknown>;
      for (const xk of Object.keys(xObj)) {
        props.push({ key: `x.${xk}`, newValue: xObj[xk] });
      }
    } else if (
      key !== 'x' &&
      typeof val === 'object' && val && !Array.isArray(val)
    ) {
      const sub = val as Record<string, unknown>;
      for (const sk of Object.keys(sub)) {
        props.push({ key: `${key}.${sk}`, newValue: sub[sk] });
      }
    } else {
      props.push({ key, newValue: val });
    }
  }
  return props;
}

const NODE_IDENTITY_ADDED = new Set(['id', 'uuid', 'kind', 'layer', 'name']);
const EDGE_IDENTITY_ADDED = new Set(['uuid', 'kind', 'from', 'to', 'layer']);
const MODIFIED_SKIP = new Set(['uuid']);

function edgeKey(e: Record<string, unknown>): string {
  return `${e.kind}|${e.from}|${e.to}|${e.layer}`;
}

function nodeLabel(n: Record<string, unknown>): string {
  return n.name ? `${n.name} (${n.id})` : String(n.id);
}

function nodeSubtitle(n: Record<string, unknown>): string {
  const parts = [n.id, n.kind, n.layer].filter(Boolean);
  return parts.join(' \u00b7 ');
}

function edgeLabel(e: Record<string, unknown>): string {
  return `${e.kind}: ${e.from} \u2192 ${e.to}`;
}

function edgeSubtitle(e: Record<string, unknown>): string {
  return String(e.layer || '');
}

function diffArchigraph(
  oldDoc: Record<string, unknown>,
  newDoc: Record<string, unknown>,
): StructuredDiff {
  const sections: SectionDiff[] = [];
  let added = 0, modified = 0, removed = 0;

  // --- Nodes ---
  const oldNodes = new Map<string, Record<string, unknown>>();
  const newNodes = new Map<string, Record<string, unknown>>();
  for (const n of (oldDoc.nodes as Record<string, unknown>[] || [])) oldNodes.set(String(n.id), n);
  for (const n of (newDoc.nodes as Record<string, unknown>[] || [])) newNodes.set(String(n.id), n);

  const nodeEntities: EntityDiff[] = [];
  for (const [id, newNode] of newNodes) {
    const oldNode = oldNodes.get(id);
    if (!oldNode) {
      nodeEntities.push({
        type: 'added',
        label: nodeLabel(newNode),
        subtitle: nodeSubtitle(newNode),
        properties: allProperties(newNode, NODE_IDENTITY_ADDED),
      });
      added++;
    } else if (!deepEqual(oldNode, newNode)) {
      nodeEntities.push({
        type: 'modified',
        label: nodeLabel(newNode),
        subtitle: nodeSubtitle(newNode),
        properties: diffProperties(oldNode, newNode, MODIFIED_SKIP),
      });
      modified++;
    }
  }
  for (const [id, oldNode] of oldNodes) {
    if (!newNodes.has(id)) {
      nodeEntities.push({
        type: 'removed',
        label: nodeLabel(oldNode),
        subtitle: nodeSubtitle(oldNode),
        properties: [],
      });
      removed++;
    }
  }
  if (nodeEntities.length > 0) sections.push({ title: 'Nodes', entities: nodeEntities });

  // --- Edges ---
  const oldEdges = new Map<string, Record<string, unknown>>();
  const newEdges = new Map<string, Record<string, unknown>>();
  for (const e of (oldDoc.edges as Record<string, unknown>[] || [])) oldEdges.set(edgeKey(e), e);
  for (const e of (newDoc.edges as Record<string, unknown>[] || [])) newEdges.set(edgeKey(e), e);

  const edgeEntities: EntityDiff[] = [];
  for (const [key, newEdge] of newEdges) {
    const oldEdge = oldEdges.get(key);
    if (!oldEdge) {
      edgeEntities.push({
        type: 'added',
        label: edgeLabel(newEdge),
        subtitle: edgeSubtitle(newEdge),
        properties: allProperties(newEdge, EDGE_IDENTITY_ADDED),
      });
      added++;
    } else if (!deepEqual(oldEdge, newEdge)) {
      edgeEntities.push({
        type: 'modified',
        label: edgeLabel(newEdge),
        subtitle: edgeSubtitle(newEdge),
        properties: diffProperties(oldEdge, newEdge, MODIFIED_SKIP),
      });
      modified++;
    }
  }
  for (const [key, oldEdge] of oldEdges) {
    if (!newEdges.has(key)) {
      edgeEntities.push({
        type: 'removed',
        label: edgeLabel(oldEdge),
        subtitle: edgeSubtitle(oldEdge),
        properties: [],
      });
      removed++;
    }
  }
  if (edgeEntities.length > 0) sections.push({ title: 'Edges', entities: edgeEntities });

  // --- Other top-level keys ---
  const skipTopLevel = new Set(['nodes', 'edges', 'profile', 'archigraph']);
  const otherEntities: EntityDiff[] = [];
  const topKeys = new Set([...Object.keys(oldDoc), ...Object.keys(newDoc)]);
  for (const key of topKeys) {
    if (skipTopLevel.has(key)) continue;
    const oldVal = oldDoc[key];
    const newVal = newDoc[key];
    if (!deepEqual(oldVal, newVal)) {
      if (oldVal === undefined) {
        otherEntities.push({
          type: 'added', label: key, subtitle: '',
          properties: [{ key, newValue: newVal }],
        });
        added++;
      } else if (newVal === undefined) {
        otherEntities.push({
          type: 'removed', label: key, subtitle: '', properties: [],
        });
        removed++;
      } else {
        otherEntities.push({
          type: 'modified', label: key, subtitle: '',
          properties: [{ key, oldValue: oldVal, newValue: newVal }],
        });
        modified++;
      }
    }
  }
  if (otherEntities.length > 0) sections.push({ title: 'Other', entities: otherEntities });

  return { sections, stats: { added, modified, removed } };
}

function diffSchema(
  oldDoc: Record<string, unknown>,
  newDoc: Record<string, unknown>,
): StructuredDiff {
  const sections: SectionDiff[] = [];
  let added = 0, modified = 0, removed = 0;

  const mapSections = ['layers', 'nodeKinds', 'edgeKinds', 'fields'] as const;
  const sectionTitles: Record<string, string> = {
    layers: 'Layers',
    nodeKinds: 'Node Kinds',
    edgeKinds: 'Edge Kinds',
    fields: 'Fields',
  };

  for (const section of mapSections) {
    const oldMap = (oldDoc[section] || {}) as Record<string, unknown>;
    const newMap = (newDoc[section] || {}) as Record<string, unknown>;
    const entities: EntityDiff[] = [];
    const allKeys = new Set([...Object.keys(oldMap), ...Object.keys(newMap)]);

    for (const key of allKeys) {
      const oldEntry = oldMap[key];
      const newEntry = newMap[key];
      if (oldEntry === undefined) {
        entities.push({
          type: 'added', label: key, subtitle: section,
          properties: newEntry && typeof newEntry === 'object'
            ? allProperties(newEntry as Record<string, unknown>, new Set())
            : [{ key: 'value', newValue: newEntry }],
        });
        added++;
      } else if (newEntry === undefined) {
        entities.push({ type: 'removed', label: key, subtitle: section, properties: [] });
        removed++;
      } else if (!deepEqual(oldEntry, newEntry)) {
        entities.push({
          type: 'modified', label: key, subtitle: section,
          properties: (typeof oldEntry === 'object' && typeof newEntry === 'object' && oldEntry && newEntry)
            ? diffProperties(oldEntry as Record<string, unknown>, newEntry as Record<string, unknown>, new Set())
            : [{ key: 'value', oldValue: oldEntry, newValue: newEntry }],
        });
        modified++;
      }
    }

    if (entities.length > 0) sections.push({ title: sectionTitles[section], entities });
  }

  // Other top-level schema keys
  const skipKeys = new Set([...mapSections, 'version', 'customer']);
  const otherEntities: EntityDiff[] = [];
  const topKeys = new Set([...Object.keys(oldDoc), ...Object.keys(newDoc)]);
  for (const key of topKeys) {
    if (skipKeys.has(key)) continue;
    const oldVal = oldDoc[key];
    const newVal = newDoc[key];
    if (!deepEqual(oldVal, newVal)) {
      if (oldVal === undefined) {
        otherEntities.push({ type: 'added', label: key, subtitle: '', properties: [{ key, newValue: newVal }] });
        added++;
      } else if (newVal === undefined) {
        otherEntities.push({ type: 'removed', label: key, subtitle: '', properties: [] });
        removed++;
      } else {
        otherEntities.push({ type: 'modified', label: key, subtitle: '', properties: [{ key, oldValue: oldVal, newValue: newVal }] });
        modified++;
      }
    }
  }
  if (otherEntities.length > 0) sections.push({ title: 'Other', entities: otherEntities });

  return { sections, stats: { added, modified, removed } };
}

function computeStructuredDiff(
  previousYaml: string,
  appliedYaml: string,
  toolName: string,
): StructuredDiff | null {
  try {
    const oldDoc = yaml.load(previousYaml) as Record<string, unknown> | null;
    const newDoc = yaml.load(appliedYaml) as Record<string, unknown> | null;
    if (!oldDoc || !newDoc) return null;

    if (toolName.includes('schema')) {
      return diffSchema(oldDoc, newDoc);
    }
    return diffArchigraph(oldDoc, newDoc);
  } catch {
    return null;
  }
}

// --- Subcomponents ---

interface EditOp {
  op: string;
  path: string;
  value?: unknown;
}

function OperationItem({ op }: { op: EditOp }) {
  const [open, setOpen] = useState(false);
  const isComplex = op.value !== undefined && typeof op.value === 'object' && op.value !== null;
  const inlineStr = op.value !== undefined ? JSON.stringify(op.value) : undefined;
  const prettyStr = isComplex ? JSON.stringify(op.value, null, 2) : undefined;
  const showExpander = isComplex && inlineStr && inlineStr.length > 60;

  return (
    <div className="border border-gray-800 rounded overflow-hidden">
      <div
        className={`flex items-start gap-2 px-3 py-2 ${showExpander ? 'cursor-pointer hover:bg-gray-800/30' : ''}`}
        onClick={() => showExpander && setOpen(!open)}
      >
        <span
          className={`mt-0.5 shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase leading-none ${
            op.op === 'set'
              ? 'bg-blue-500/20 text-blue-400 ring-1 ring-inset ring-blue-500/30'
              : op.op === 'add'
                ? 'bg-green-500/20 text-green-400 ring-1 ring-inset ring-green-500/30'
                : 'bg-red-500/20 text-red-400 ring-1 ring-inset ring-red-500/30'
          }`}
        >
          {op.op}
        </span>
        <div className="flex-1 min-w-0">
          <div className="font-mono text-xs text-gray-300 break-all">{op.path}</div>
          {inlineStr && !showExpander && (
            <div className="font-mono text-[11px] text-gray-500 mt-0.5 truncate">{inlineStr}</div>
          )}
          {showExpander && !open && (
            <div className="font-mono text-[11px] text-gray-500 mt-0.5 truncate">{inlineStr}</div>
          )}
        </div>
        {showExpander && (
          <span className="text-gray-600 mt-1 shrink-0">
            {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </span>
        )}
      </div>
      {open && prettyStr && (
        <pre className="px-3 py-2 text-[11px] leading-relaxed text-gray-400 bg-gray-950/50 border-t border-gray-800 overflow-x-auto">
          {prettyStr}
        </pre>
      )}
    </div>
  );
}

function ValueDisplay({ value }: { value: unknown }) {
  if (value === undefined || value === null) {
    return <span className="italic text-gray-600">none</span>;
  }
  if (typeof value === 'boolean') {
    return <span className="font-mono">{String(value)}</span>;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return <span className="font-mono">{String(value)}</span>;
  }
  if (Array.isArray(value)) {
    const allPrimitive = value.every((v) => typeof v !== 'object' || v === null);
    if (allPrimitive) {
      return <span className="font-mono">{value.join(', ')}</span>;
    }
  }
  return <span className="font-mono break-all">{JSON.stringify(value)}</span>;
}

function PropertyRow({ diff, entityType }: { diff: PropertyDiff; entityType: 'added' | 'modified' | 'removed' }) {
  if (entityType === 'added') {
    return (
      <div className="flex gap-2 text-xs pl-4 py-0.5">
        <span className="text-gray-500 shrink-0 w-32 text-right">{diff.key}</span>
        <span className="text-green-400"><ValueDisplay value={diff.newValue} /></span>
      </div>
    );
  }

  if (entityType === 'modified') {
    const wasRemoved = diff.newValue === undefined;
    const wasAdded = diff.oldValue === undefined;

    return (
      <div className="flex gap-2 text-xs pl-4 py-0.5">
        <span className="text-gray-500 shrink-0 w-32 text-right">{diff.key}</span>
        <span className="flex-1 min-w-0">
          {wasAdded ? (
            <span className="text-green-400"><ValueDisplay value={diff.newValue} /></span>
          ) : wasRemoved ? (
            <span className="text-red-400 italic">removed</span>
          ) : (
            <>
              <span className="text-red-400 line-through"><ValueDisplay value={diff.oldValue} /></span>
              <span className="text-gray-600 mx-1">&rarr;</span>
              <span className="text-green-400"><ValueDisplay value={diff.newValue} /></span>
            </>
          )}
        </span>
      </div>
    );
  }

  return null;
}

function EntityCard({ entity }: { entity: EntityDiff }) {
  const borderColor = entity.type === 'added'
    ? 'border-l-green-500'
    : entity.type === 'modified'
      ? 'border-l-blue-500'
      : 'border-l-red-500';

  const badge = entity.type === 'added'
    ? { text: '+', cls: 'bg-green-500/20 text-green-400' }
    : entity.type === 'modified'
      ? { text: '~', cls: 'bg-blue-500/20 text-blue-400' }
      : { text: '\u2212', cls: 'bg-red-500/20 text-red-400' };

  return (
    <div className={`border-l-2 ${borderColor} pl-3 py-1.5`}>
      <div className="flex items-center gap-2">
        <span className={`shrink-0 w-5 h-5 flex items-center justify-center rounded text-[11px] font-bold ${badge.cls}`}>
          {badge.text}
        </span>
        <span className="text-sm text-gray-200 font-medium truncate">{entity.label}</span>
      </div>
      {entity.subtitle && (
        <div className="text-[11px] text-gray-500 ml-7">{entity.subtitle}</div>
      )}
      {entity.properties.length > 0 && (
        <div className="mt-1 ml-3">
          {entity.properties.map((prop, i) => (
            <PropertyRow key={i} diff={prop} entityType={entity.type} />
          ))}
        </div>
      )}
    </div>
  );
}

function DiffSummary({ stats }: { stats: { added: number; modified: number; removed: number } }) {
  const parts: JSX.Element[] = [];
  if (stats.added > 0) parts.push(<span key="a" className="text-green-400">{stats.added} added</span>);
  if (stats.modified > 0) parts.push(<span key="m" className="text-blue-400">{stats.modified} modified</span>);
  if (stats.removed > 0) parts.push(<span key="r" className="text-red-400">{stats.removed} removed</span>);

  if (parts.length === 0) return null;

  return (
    <div className="flex items-center gap-1 text-xs">
      {parts.map((part, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <span className="text-gray-600">&middot;</span>}
          {part}
        </span>
      ))}
    </div>
  );
}

// --- Main dialog ---

interface Props {
  tool: ChatToolUse;
  onClose: () => void;
}

export function ChangePreviewDialog({ tool, onClose }: Props) {
  const diff = useMemo(() => {
    if (!tool.previousYaml || !tool.appliedYaml) return null;
    return computeStructuredDiff(tool.previousYaml, tool.appliedYaml, tool.name);
  }, [tool.previousYaml, tool.appliedYaml, tool.name]);

  const operations =
    tool.name === 'edit_archigraph' || tool.name === 'edit_schema'
      ? (tool.input.operations as EditOp[] | undefined)
      : null;

  const toolLabel = tool.name.includes('update_') ? 'full replacement' : 'targeted edits';

  const hasContent = (diff && diff.sections.length > 0) || (operations && operations.length > 0);

  return (
    <Dialog title="Change Preview" onClose={onClose} maxWidth="4xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-gray-800 mb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 bg-gray-800 rounded text-[11px] font-mono text-gray-500">
              {tool.name}
            </span>
            <span className="text-[11px] text-gray-600">{toolLabel}</span>
          </div>
          <div className="text-sm text-gray-200">{tool.summary}</div>
        </div>
        {diff && <DiffSummary stats={diff.stats} />}
      </div>

      {/* Operations (collapsed by default) */}
      {operations && operations.length > 0 && (
        <details className="mb-5">
          <summary className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-400 select-none">
            Operations ({operations.length})
          </summary>
          <div className="space-y-1.5 mt-2">
            {operations.map((op, i) => (
              <OperationItem key={i} op={op} />
            ))}
          </div>
        </details>
      )}

      {/* Structured diff sections */}
      {diff && diff.sections.map((section, si) => (
        <div key={si} className="mb-5">
          <h3 className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-2">
            {section.title} ({section.entities.length})
          </h3>
          <div className="space-y-2">
            {section.entities.map((entity, ei) => (
              <EntityCard key={ei} entity={entity} />
            ))}
          </div>
        </div>
      ))}

      {!hasContent && (
        <div className="text-center text-gray-500 py-8 text-sm">No changes to display</div>
      )}
    </Dialog>
  );
}
