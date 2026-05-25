import { useState } from 'react';
import { Plus, Trash2, ChevronDown, ChevronRight, X, ArrowRight, ExternalLink } from 'lucide-react';
import { ListDetailLayout } from './ListDetailLayout';
import { AddItemDialog } from './AddItemDialog';
import { CYTOSCAPE_SHAPES, WIDGET_TYPES } from '../../types/schema';
import type { ResolvedSchema, ResolvedKindDef, ResolvedFieldDef } from '../../types/schema';
import type { SchemaUsage } from '../../lib/schema/usage';

const FIELD_TYPES = ['string', 'number', 'integer', 'boolean', 'object', 'array'] as const;

interface NodeKindsTabProps {
  draft: ResolvedSchema;
  updateDraft: (updater: (prev: ResolvedSchema) => ResolvedSchema) => void;
  usage?: SchemaUsage;
  onNavigateToEdge?: (edgeKindId: string) => void;
}

export function NodeKindsTab({ draft, updateDraft, usage, onNavigateToEdge }: NodeKindsTabProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showAddField, setShowAddField] = useState(false);
  const [expandedField, setExpandedField] = useState<string | null>(null);

  const kinds = Object.entries(draft.nodeKinds).sort(([, a], [, b]) => a.label.localeCompare(b.label));
  const selected = selectedId ? draft.nodeKinds[selectedId] : null;

  const handleAdd = (id: string) => {
    updateDraft((prev) => ({
      ...prev,
      nodeKinds: {
        ...prev.nodeKinds,
        [id]: {
          id,
          label: id.charAt(0).toUpperCase() + id.slice(1),
          description: undefined,
          defaultVisible: true,
          recursive: false,
          implementable: false,
          buildPrompt: '',
          semantic: '',
          ui: { shape: 'ellipse', color: '#666666' },
        },
      },
    }));
    setSelectedId(id);
  };

  const handleDelete = (id: string) => {
    updateDraft((prev) => {
      const { [id]: _, ...rest } = prev.nodeKinds;

      // Clean up connection rules that reference this node kind
      const connectionRules = { ...prev.connectionRules };
      for (const [edgeKind, rules] of Object.entries(connectionRules)) {
        connectionRules[edgeKind] = rules
          .map((rule) => ({
            from: rule.from.filter((k) => k !== id),
            to: rule.to.filter((k) => k !== id),
          }))
          .filter((rule) => rule.from.length > 0 && rule.to.length > 0);
        if (connectionRules[edgeKind].length === 0) {
          delete connectionRules[edgeKind];
        }
      }

      // Clean up fields appliesTo.nodeKinds
      const fields = { ...prev.fields };
      for (const [key, field] of Object.entries(fields)) {
        if (field.appliesTo.nodeKinds?.includes(id)) {
          fields[key] = {
            ...field,
            appliesTo: {
              ...field.appliesTo,
              nodeKinds: field.appliesTo.nodeKinds!.filter((k) => k !== id),
            },
          };
        }
      }

      // Clean up validation.requiredByNodeKind
      const validation = { ...prev.validation };
      if (validation.requiredByNodeKind) {
        const { [id]: __, ...restReq } = validation.requiredByNodeKind;
        validation.requiredByNodeKind = restReq;
      }

      // Clean up forms.nodesByKind
      const forms = { ...prev.forms };
      if (forms.nodesByKind) {
        const { [id]: ___, ...restForms } = forms.nodesByKind;
        forms.nodesByKind = restForms;
      }

      return { ...prev, nodeKinds: rest, connectionRules, fields, validation, forms };
    });
    if (selectedId === id) setSelectedId(null);
  };

  const updateKind = (id: string, updates: Partial<ResolvedKindDef>) => {
    updateDraft((prev) => ({
      ...prev,
      nodeKinds: {
        ...prev.nodeKinds,
        [id]: { ...prev.nodeKinds[id], ...updates },
      },
    }));
  };

  const updateKindUI = (id: string, uiUpdates: Record<string, unknown>) => {
    updateDraft((prev) => ({
      ...prev,
      nodeKinds: {
        ...prev.nodeKinds,
        [id]: {
          ...prev.nodeKinds[id],
          ui: { ...prev.nodeKinds[id].ui, ...uiUpdates },
        },
      },
    }));
  };

  // --- Fields logic ---
  const getApplicableFields = (nodeKindId: string) => {
    return Object.entries(draft.fields).filter(([, f]) => {
      if (!f.appliesTo.nodes) return false;
      if (f.appliesTo.nodeKinds === null) return true;
      return f.appliesTo.nodeKinds.includes(nodeKindId);
    }).sort(([a], [b]) => a.localeCompare(b));
  };

  const handleAddField = (key: string) => {
    if (!selectedId) return;
    updateDraft((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        [key]: {
          key,
          type: 'string',
          label: key.split('.').pop()?.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || key,
          description: undefined,
          required: false,
          readOnly: false,
          appliesTo: { nodes: true, edges: false, nodeKinds: [selectedId], edgeKinds: null, layers: null },
          ui: { widget: 'text', section: 'General', order: 0 },
        } as ResolvedFieldDef,
      },
    }));
    setExpandedField(key);
  };

  const handleRemoveFieldFromKind = (key: string) => {
    if (!selectedId) return;
    updateDraft((prev) => {
      const field = prev.fields[key];
      if (!field) return prev;

      const fields = { ...prev.fields };

      if (field.appliesTo.nodeKinds === null) {
        // Currently applies to all node kinds - change to all except this one
        const allKinds = Object.keys(prev.nodeKinds).filter((k) => k !== selectedId);
        fields[key] = {
          ...field,
          appliesTo: {
            ...field.appliesTo,
            nodeKinds: allKinds.length > 0 ? allKinds : [],
          },
        };
      } else {
        // Remove this kind from the list
        const remaining = field.appliesTo.nodeKinds.filter((k) => k !== selectedId);
        if (remaining.length === 0 && !field.appliesTo.edges) {
          // No more applicability - delete the field entirely
          delete fields[key];
        } else {
          fields[key] = {
            ...field,
            appliesTo: {
              ...field.appliesTo,
              nodeKinds: remaining.length > 0 ? remaining : null,
            },
          };
        }
      }

      return { ...prev, fields };
    });
    if (expandedField === key) setExpandedField(null);
  };

  const updateField = (key: string, updates: Partial<ResolvedFieldDef>) => {
    updateDraft((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        [key]: { ...prev.fields[key], ...updates },
      },
    }));
  };

  const updateFieldUI = (key: string, uiUpdates: Record<string, unknown>) => {
    updateDraft((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        [key]: {
          ...prev.fields[key],
          ui: { ...prev.fields[key].ui, ...uiUpdates },
        },
      },
    }));
  };

  // --- Connections logic ---
  const getEdgeConnections = (nodeKindId: string) => {
    return Object.entries(draft.edgeKinds)
      .sort(([, a], [, b]) => a.label.localeCompare(b.label))
      .map(([edgeId, edgeDef]) => {
        const rules = draft.connectionRules[edgeId] || [];
        const canBeSource = rules.some((r) => r.from.includes(nodeKindId));
        const canBeTarget = rules.some((r) => r.to.includes(nodeKindId));

        // Compute which node kinds this node can reach (outgoing targets)
        const outgoingTargets = new Set<string>();
        for (const rule of rules) {
          if (rule.from.includes(nodeKindId)) {
            for (const t of rule.to) outgoingTargets.add(t);
          }
        }

        // Compute which node kinds can reach this node (incoming sources)
        const incomingSources = new Set<string>();
        for (const rule of rules) {
          if (rule.to.includes(nodeKindId)) {
            for (const f of rule.from) incomingSources.add(f);
          }
        }

        return {
          edgeId,
          label: edgeDef.label,
          color: edgeDef.ui.color,
          canBeSource,
          canBeTarget,
          outgoingTargets: [...outgoingTargets],
          incomingSources: [...incomingSources],
        };
      });
  };

  const toggleConnection = (edgeKindId: string, direction: 'from' | 'to', enable: boolean) => {
    if (!selectedId) return;
    updateDraft((prev) => {
      const connectionRules = { ...prev.connectionRules };
      const rules = [...(connectionRules[edgeKindId] || [])];

      if (enable) {
        if (rules.length === 0) {
          rules.push(
            direction === 'from'
              ? { from: [selectedId], to: [] }
              : { from: [], to: [selectedId] }
          );
        } else {
          const ruleIdx = rules.findIndex((r) => direction === 'from' ? r.to.length > 0 : r.from.length > 0);
          const targetIdx = ruleIdx >= 0 ? ruleIdx : 0;
          rules[targetIdx] = {
            ...rules[targetIdx],
            [direction]: [...rules[targetIdx][direction], selectedId],
          };
        }
      } else {
        for (let i = 0; i < rules.length; i++) {
          if (rules[i][direction].includes(selectedId)) {
            rules[i] = {
              ...rules[i],
              [direction]: rules[i][direction].filter((k) => k !== selectedId),
            };
          }
        }
        const cleaned = rules.filter((r) => r.from.length > 0 || r.to.length > 0);
        if (cleaned.length === 0) {
          delete connectionRules[edgeKindId];
          return { ...prev, connectionRules };
        }
      }

      connectionRules[edgeKindId] = rules.filter((r) => r.from.length > 0 || r.to.length > 0);
      if (connectionRules[edgeKindId].length === 0) {
        delete connectionRules[edgeKindId];
      }
      return { ...prev, connectionRules };
    });
  };

  return (
    <>
      <ListDetailLayout
        list={
          <div className="flex flex-col h-full">
            <div className="p-3 border-b border-gray-800 flex items-center justify-between">
              <span className="text-sm font-medium text-gray-400">Node Kinds ({kinds.length})</span>
              <button
                onClick={() => setShowAdd(true)}
                className="p-1 text-gray-400 hover:text-blue-400 transition-colors"
                title="Add Node Kind"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {kinds.map(([id, kind]) => {
                const count = usage?.nodeKindUsage[id] ?? 0;
                return (
                  <button
                    key={id}
                    onClick={() => setSelectedId(id)}
                    className={`w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-gray-800/50 transition-colors ${
                      selectedId === id ? 'bg-gray-800 border-l-2 border-blue-500' : 'border-l-2 border-transparent'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: kind.ui.color }}
                    />
                    <span className="text-sm text-gray-300 truncate">{kind.label}</span>
                    {count > 0 && (
                      <span className="text-xs text-gray-500 ml-auto shrink-0">{count}</span>
                    )}
                    <span className={`text-xs text-gray-600 ${count > 0 ? '' : 'ml-auto'}`}>{id}</span>
                  </button>
                );
              })}
            </div>
          </div>
        }
        detail={
          selected && selectedId ? (
            <div className="space-y-6 overflow-y-auto h-full p-6">
              <div className="max-w-lg space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-medium text-gray-200">
                    {selected.label}
                    <span className="text-xs text-gray-600 ml-2 font-normal">{selectedId}</span>
                  </h3>
                  {(() => {
                    const count = usage?.nodeKindUsage[selectedId] ?? 0;
                    return count > 0 ? (
                      <span className="text-xs text-amber-500" title={`Used by ${count} node(s)`}>
                        In use ({count})
                      </span>
                    ) : (
                      <button
                        onClick={() => handleDelete(selectedId)}
                        className="p-1.5 text-gray-500 hover:text-red-400 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    );
                  })()}
                </div>

                {(usage?.nodeKindUsage[selectedId] ?? 0) > 0 && (
                  <p className="text-xs text-amber-500/80">
                    This kind is used by {usage!.nodeKindUsage[selectedId]} node(s) and cannot be deleted.
                  </p>
                )}

                {/* Properties Section */}
                <Section title="Properties">
                  <Field label="Label">
                    <input
                      type="text"
                      value={selected.label}
                      onChange={(e) => updateKind(selectedId, { label: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </Field>

                  <Field label="Description">
                    <textarea
                      value={selected.description || ''}
                      onChange={(e) => updateKind(selectedId, { description: e.target.value || undefined })}
                      rows={2}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500 resize-none"
                    />
                  </Field>

                  <Field label="Shape">
                    <select
                      value={selected.ui.shape}
                      onChange={(e) => updateKindUI(selectedId, { shape: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500"
                    >
                      {Object.keys(CYTOSCAPE_SHAPES).map((shape) => (
                        <option key={shape} value={shape}>{shape}</option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Color">
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={selected.ui.color}
                        onChange={(e) => updateKindUI(selectedId, { color: e.target.value })}
                        className="w-10 h-10 rounded border border-gray-700 cursor-pointer bg-transparent"
                      />
                      <input
                        type="text"
                        value={selected.ui.color}
                        onChange={(e) => updateKindUI(selectedId, { color: e.target.value })}
                        className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </Field>

                  <Field label="Default Visible">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selected.defaultVisible}
                        onChange={(e) => updateKind(selectedId, { defaultVisible: e.target.checked })}
                        className="rounded border-gray-600 text-blue-500 focus:ring-blue-500 bg-gray-700"
                      />
                      <span className="text-sm text-gray-300">Visible by default in filters</span>
                    </label>
                  </Field>

                  <Field label="Recursive">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selected.recursive || false}
                        onChange={(e) => updateKind(selectedId, { recursive: e.target.checked })}
                        className="rounded border-gray-600 text-blue-500 focus:ring-blue-500 bg-gray-700"
                      />
                      <span className="text-sm text-gray-300">Nodes of this kind can contain sub-archigraphs</span>
                    </label>
                  </Field>

                  <Field label="Implementable">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selected.implementable || false}
                        onChange={(e) => updateKind(selectedId, { implementable: e.target.checked })}
                        className="rounded border-gray-600 text-blue-500 focus:ring-blue-500 bg-gray-700"
                      />
                      <span className="text-sm text-gray-300">Default for this kind — individual nodes can override with <code className="text-gray-400">implementable: true/false</code></span>
                    </label>
                  </Field>

                  {selected.implementable && (
                    <Field label="Build Prompt">
                      <textarea
                        value={selected.buildPrompt || ''}
                        onChange={(e) => updateKind(selectedId, { buildPrompt: e.target.value || undefined })}
                        rows={6}
                        placeholder="Instructions for AI agents implementing nodes of this kind..."
                        className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500 resize-y font-mono"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Guidance injected into the AGENTS.md when building nodes of this kind.
                        Describe what this kind represents, what to focus on, and domain-specific requirements.
                      </p>
                    </Field>
                  )}
                </Section>
              </div>

              {/* Fields Section */}
              <div className="max-w-xl">
                <Section
                  title="Fields"
                  action={
                    <button
                      onClick={() => setShowAddField(true)}
                      className="p-1 text-gray-400 hover:text-blue-400 transition-colors"
                      title="Add Field"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  }
                >
                  {(() => {
                    const applicable = getApplicableFields(selectedId);
                    if (applicable.length === 0) {
                      return <p className="text-sm text-gray-600 italic">No fields apply to this node kind.</p>;
                    }
                    return (
                      <div className="space-y-1">
                        {applicable.map(([key, field]) => (
                          <div key={key} className="border border-gray-800 rounded">
                            <button
                              onClick={() => setExpandedField(expandedField === key ? null : key)}
                              className="w-full px-3 py-2 flex items-center gap-2 hover:bg-gray-800/50 text-left"
                            >
                              {expandedField === key
                                ? <ChevronDown className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                                : <ChevronRight className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                              }
                              <span className="text-sm text-gray-300 truncate">{key}</span>
                              <span className="text-xs text-gray-600 ml-auto shrink-0">{field.type} / {field.ui.widget}</span>
                            </button>
                            {expandedField === key && (
                              <div className="px-3 pb-3 pt-1 border-t border-gray-800 space-y-3">
                                <FieldEditor field={field} fieldKey={key} updateField={updateField} updateFieldUI={updateFieldUI} />
                                <div className="pt-2 border-t border-gray-800">
                                  <button
                                    onClick={() => handleRemoveFieldFromKind(key)}
                                    className="text-xs text-red-400 hover:text-red-300 transition-colors"
                                  >
                                    Remove from this kind
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </Section>
              </div>

              {/* Connections Section */}
              <div className="max-w-xl">
                <Section title="Connections">
                  {(() => {
                    const connections = getEdgeConnections(selectedId);
                    const active = connections.filter((c) => c.canBeSource || c.canBeTarget);
                    const inactive = connections.filter((c) => !c.canBeSource && !c.canBeTarget);

                    if (connections.length === 0) {
                      return <p className="text-sm text-gray-600 italic">No edge kinds defined.</p>;
                    }

                    return (
                      <div className="space-y-3">
                        {active.length === 0 && (
                          <p className="text-sm text-gray-600 italic">No connections configured for this node kind.</p>
                        )}
                        {active.map(({ edgeId, label, color, canBeSource, canBeTarget, outgoingTargets, incomingSources }) => (
                          <div key={edgeId} className="border border-gray-800 rounded-lg p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                                <span className="text-sm font-medium text-gray-300">{label}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <label className="flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={canBeSource}
                                    onChange={(e) => toggleConnection(edgeId, 'from', e.target.checked)}
                                    className="rounded border-gray-600 text-blue-500 focus:ring-blue-500 bg-gray-700"
                                  />
                                  <span className="text-xs text-gray-500">Out</span>
                                </label>
                                <label className="flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={canBeTarget}
                                    onChange={(e) => toggleConnection(edgeId, 'to', e.target.checked)}
                                    className="rounded border-gray-600 text-blue-500 focus:ring-blue-500 bg-gray-700"
                                  />
                                  <span className="text-xs text-gray-500">In</span>
                                </label>
                                {onNavigateToEdge && (
                                  <button
                                    onClick={() => onNavigateToEdge(edgeId)}
                                    className="p-1 text-gray-500 hover:text-blue-400 transition-colors"
                                    title={`Edit ${label} edge kind`}
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {canBeSource && outgoingTargets.length > 0 && (
                              <div className="flex items-start gap-2 pl-4">
                                <div className="flex items-center gap-1 shrink-0 mt-0.5">
                                  <ArrowRight className="w-3 h-3 text-gray-600" />
                                  <span className="text-xs text-gray-500">to</span>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {outgoingTargets.map((nk) => (
                                    <NodeKindPill key={nk} kindId={nk} draft={draft} />
                                  ))}
                                </div>
                              </div>
                            )}
                            {canBeSource && outgoingTargets.length === 0 && (
                              <div className="pl-4">
                                <span className="text-xs text-gray-600 italic">Outgoing, no target kinds configured</span>
                              </div>
                            )}

                            {canBeTarget && incomingSources.length > 0 && (
                              <div className="flex items-start gap-2 pl-4">
                                <div className="flex items-center gap-1 shrink-0 mt-0.5">
                                  <ArrowRight className="w-3 h-3 text-gray-600 rotate-180" />
                                  <span className="text-xs text-gray-500">from</span>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {incomingSources.map((nk) => (
                                    <NodeKindPill key={nk} kindId={nk} draft={draft} />
                                  ))}
                                </div>
                              </div>
                            )}
                            {canBeTarget && incomingSources.length === 0 && (
                              <div className="pl-4">
                                <span className="text-xs text-gray-600 italic">Incoming, no source kinds configured</span>
                              </div>
                            )}
                          </div>
                        ))}

                        {/* Inactive edge kinds - collapsed add area */}
                        {inactive.length > 0 && (
                          <details className="group">
                            <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-400 transition-colors select-none">
                              Add connections ({inactive.length} more edge kind{inactive.length !== 1 ? 's' : ''})
                            </summary>
                            <div className="mt-2 space-y-1">
                              {inactive.map(({ edgeId, label, color }) => (
                                <div key={edgeId} className="flex items-center justify-between px-3 py-1.5 rounded hover:bg-gray-800/50">
                                  <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                                    <span className="text-sm text-gray-500">{label}</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={false}
                                        onChange={() => toggleConnection(edgeId, 'from', true)}
                                        className="rounded border-gray-600 text-blue-500 focus:ring-blue-500 bg-gray-700"
                                      />
                                      <span className="text-xs text-gray-600">Out</span>
                                    </label>
                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={false}
                                        onChange={() => toggleConnection(edgeId, 'to', true)}
                                        className="rounded border-gray-600 text-blue-500 focus:ring-blue-500 bg-gray-700"
                                      />
                                      <span className="text-xs text-gray-600">In</span>
                                    </label>
                                    {onNavigateToEdge && (
                                      <button
                                        onClick={() => onNavigateToEdge(edgeId)}
                                        className="p-1 text-gray-500 hover:text-blue-400 transition-colors"
                                        title={`Edit ${label} edge kind`}
                                      >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </details>
                        )}
                      </div>
                    );
                  })()}
                </Section>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-600 text-sm">
              Select a node kind to edit
            </div>
          )
        }
      />
      {showAdd && (
        <AddItemDialog
          title="Add Node Kind"
          placeholder="e.g. service, database, queue..."
          existingIds={Object.keys(draft.nodeKinds)}
          onAdd={handleAdd}
          onClose={() => setShowAdd(false)}
        />
      )}
      {showAddField && (
        <AddItemDialog
          title="Add Field"
          placeholder="e.g. x.ops.priority, x.team..."
          existingIds={Object.keys(draft.fields)}
          onAdd={handleAddField}
          onClose={() => setShowAddField(false)}
        />
      )}
    </>
  );
}

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="border border-gray-800 rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-400">{title}</h4>
        {action}
      </div>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      {children}
    </div>
  );
}

function FieldEditor({
  field,
  fieldKey,
  updateField,
  updateFieldUI,
}: {
  field: ResolvedFieldDef;
  fieldKey: string;
  updateField: (key: string, updates: Partial<ResolvedFieldDef>) => void;
  updateFieldUI: (key: string, uiUpdates: Record<string, unknown>) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Type">
          <select
            value={field.type}
            onChange={(e) => updateField(fieldKey, { type: e.target.value as typeof FIELD_TYPES[number] })}
            className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500"
          >
            {FIELD_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </Field>

        <Field label="Widget">
          <select
            value={field.ui.widget}
            onChange={(e) => updateFieldUI(fieldKey, { widget: e.target.value })}
            className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500"
          >
            {WIDGET_TYPES.map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Label">
        <input
          type="text"
          value={field.label}
          onChange={(e) => updateField(fieldKey, { label: e.target.value })}
          className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500"
        />
      </Field>

      <Field label="Description">
        <textarea
          value={field.description || ''}
          onChange={(e) => updateField(fieldKey, { description: e.target.value || undefined })}
          rows={2}
          className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500 resize-none"
        />
      </Field>

      <Field label="Format">
        <input
          type="text"
          value={field.format || ''}
          onChange={(e) => updateField(fieldKey, { format: e.target.value || undefined })}
          placeholder="e.g. uri, date-time, email..."
          className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500"
        />
      </Field>

      <div className="flex gap-6">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={field.required}
            onChange={(e) => updateField(fieldKey, { required: e.target.checked })}
            className="rounded border-gray-600 text-blue-500 focus:ring-blue-500 bg-gray-700"
          />
          <span className="text-sm text-gray-300">Required</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={field.readOnly}
            onChange={(e) => updateField(fieldKey, { readOnly: e.target.checked })}
            className="rounded border-gray-600 text-blue-500 focus:ring-blue-500 bg-gray-700"
          />
          <span className="text-sm text-gray-300">Read Only</span>
        </label>
      </div>

      <Field label="Enum Values">
        <EnumEditor
          values={field.enum as string[] || []}
          onChange={(values) => updateField(fieldKey, { enum: values.length > 0 ? values : undefined })}
        />
      </Field>

      <Field label="Default">
        <input
          type="text"
          value={field.default != null ? String(field.default) : ''}
          onChange={(e) => {
            const v = e.target.value;
            let parsed: unknown = v;
            if (field.type === 'boolean') parsed = v === 'true';
            else if (field.type === 'number' || field.type === 'integer') parsed = v ? Number(v) : undefined;
            else if (v === '') parsed = undefined;
            updateField(fieldKey, { default: parsed });
          }}
          placeholder="Default value..."
          className="w-full px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500"
        />
      </Field>
    </div>
  );
}

function NodeKindPill({ kindId, draft }: { kindId: string; draft: ResolvedSchema }) {
  const kind = draft.nodeKinds[kindId];
  if (!kind) return <span className="text-xs text-gray-600">{kindId}</span>;
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-gray-800 border border-gray-700 rounded text-xs text-gray-300">
      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: kind.ui.color }} />
      {kind.label}
    </span>
  );
}

function EnumEditor({ values, onChange }: { values: string[]; onChange: (v: string[]) => void }) {
  const [input, setInput] = useState('');

  const add = () => {
    const v = input.trim();
    if (!v || values.includes(v)) return;
    onChange([...values, v]);
    setInput('');
  };

  const remove = (idx: number) => {
    onChange(values.filter((_, i) => i !== idx));
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {values.map((v, i) => (
          <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-800 border border-gray-700 rounded text-sm text-gray-300">
            {v}
            <button onClick={() => remove(i)} className="text-gray-500 hover:text-red-400">
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        {values.length === 0 && <span className="text-xs text-gray-600">No enum values (free text)</span>}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="Add value..."
          className="flex-1 px-2 py-1.5 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500"
        />
        <button
          onClick={add}
          disabled={!input.trim()}
          className="px-3 py-1.5 bg-gray-700 text-gray-300 rounded text-sm hover:bg-gray-600 disabled:opacity-50"
        >
          Add
        </button>
      </div>
    </div>
  );
}
