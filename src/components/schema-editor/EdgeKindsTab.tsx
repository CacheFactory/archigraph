import { useState } from 'react';
import { Plus, Trash2, ChevronDown, ChevronRight, X } from 'lucide-react';
import { ListDetailLayout } from './ListDetailLayout';
import { AddItemDialog } from './AddItemDialog';
import { WIDGET_TYPES } from '../../types/schema';
import type { ResolvedSchema, ResolvedKindDef, ResolvedFieldDef } from '../../types/schema';
import type { SchemaUsage } from '../../lib/schema/usage';

const FIELD_TYPES = ['string', 'number', 'integer', 'boolean', 'object', 'array'] as const;

interface EdgeKindsTabProps {
  draft: ResolvedSchema;
  updateDraft: (updater: (prev: ResolvedSchema) => ResolvedSchema) => void;
  usage?: SchemaUsage;
  initialSelectedId?: string | null;
}

export function EdgeKindsTab({ draft, updateDraft, usage, initialSelectedId }: EdgeKindsTabProps) {
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId ?? null);
  const [showAdd, setShowAdd] = useState(false);
  const [showAddField, setShowAddField] = useState(false);
  const [expandedField, setExpandedField] = useState<string | null>(null);

  const kinds = Object.entries(draft.edgeKinds).sort(([, a], [, b]) => a.label.localeCompare(b.label));
  const selected = selectedId ? draft.edgeKinds[selectedId] : null;

  const handleAdd = (id: string) => {
    updateDraft((prev) => ({
      ...prev,
      edgeKinds: {
        ...prev.edgeKinds,
        [id]: {
          id,
          label: id.charAt(0).toUpperCase() + id.slice(1),
          description: undefined,
          defaultVisible: true,
          recursive: false,
          implementable: false,
          buildPrompt: '',
          semantic: '',
          ui: { shape: 'bezier', color: '#666666' },
        },
      },
    }));
    setSelectedId(id);
  };

  const handleDelete = (id: string) => {
    updateDraft((prev) => {
      const { [id]: _, ...rest } = prev.edgeKinds;

      // Clean up connection rules for this edge kind
      const { [id]: __, ...connectionRules } = prev.connectionRules;

      // Clean up fields appliesTo.edgeKinds
      const fields = { ...prev.fields };
      for (const [key, field] of Object.entries(fields)) {
        if (field.appliesTo.edgeKinds?.includes(id)) {
          fields[key] = {
            ...field,
            appliesTo: {
              ...field.appliesTo,
              edgeKinds: field.appliesTo.edgeKinds!.filter((k) => k !== id),
            },
          };
        }
      }

      // Clean up validation.requiredByEdgeKind
      const validation = { ...prev.validation };
      if (validation.requiredByEdgeKind) {
        const { [id]: ___, ...restReq } = validation.requiredByEdgeKind;
        validation.requiredByEdgeKind = restReq;
      }

      // Clean up forms.edgesByKind
      const forms = { ...prev.forms };
      if (forms.edgesByKind) {
        const { [id]: ____, ...restForms } = forms.edgesByKind;
        forms.edgesByKind = restForms;
      }

      return { ...prev, edgeKinds: rest, connectionRules, fields, validation, forms };
    });
    if (selectedId === id) setSelectedId(null);
  };

  const updateKind = (id: string, updates: Partial<ResolvedKindDef>) => {
    updateDraft((prev) => ({
      ...prev,
      edgeKinds: {
        ...prev.edgeKinds,
        [id]: { ...prev.edgeKinds[id], ...updates },
      },
    }));
  };

  const updateKindUI = (id: string, uiUpdates: Record<string, unknown>) => {
    updateDraft((prev) => ({
      ...prev,
      edgeKinds: {
        ...prev.edgeKinds,
        [id]: {
          ...prev.edgeKinds[id],
          ui: { ...prev.edgeKinds[id].ui, ...uiUpdates },
        },
      },
    }));
  };

  // --- Fields logic ---
  const getApplicableFields = (edgeKindId: string) => {
    return Object.entries(draft.fields).filter(([, f]) => {
      if (!f.appliesTo.edges) return false;
      if (f.appliesTo.edgeKinds === null) return true;
      return f.appliesTo.edgeKinds.includes(edgeKindId);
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
          appliesTo: { nodes: false, edges: true, nodeKinds: null, edgeKinds: [selectedId], layers: null },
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

      if (field.appliesTo.edgeKinds === null) {
        // Currently applies to all edge kinds - change to all except this one
        const allKinds = Object.keys(prev.edgeKinds).filter((k) => k !== selectedId);
        fields[key] = {
          ...field,
          appliesTo: {
            ...field.appliesTo,
            edgeKinds: allKinds.length > 0 ? allKinds : [],
          },
        };
      } else {
        // Remove this kind from the list
        const remaining = field.appliesTo.edgeKinds.filter((k) => k !== selectedId);
        if (remaining.length === 0 && !field.appliesTo.nodes) {
          // No more applicability - delete the field entirely
          delete fields[key];
        } else {
          fields[key] = {
            ...field,
            appliesTo: {
              ...field.appliesTo,
              edgeKinds: remaining.length > 0 ? remaining : null,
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

  return (
    <>
      <ListDetailLayout
        list={
          <div className="flex flex-col h-full">
            <div className="p-3 border-b border-gray-800 flex items-center justify-between">
              <span className="text-sm font-medium text-gray-400">Edge Kinds ({kinds.length})</span>
              <button
                onClick={() => setShowAdd(true)}
                className="p-1 text-gray-400 hover:text-blue-400 transition-colors"
                title="Add Edge Kind"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {kinds.map(([id, kind]) => {
                const count = usage?.edgeKindUsage[id] ?? 0;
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
                    const count = usage?.edgeKindUsage[selectedId] ?? 0;
                    return count > 0 ? (
                      <span className="text-xs text-amber-500" title={`Used by ${count} edge(s)`}>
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

                {(usage?.edgeKindUsage[selectedId] ?? 0) > 0 && (
                  <p className="text-xs text-amber-500/80">
                    This kind is used by {usage!.edgeKindUsage[selectedId]} edge(s) and cannot be deleted.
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

                  <Field label="Semantic Role">
                    <select
                      value={selected.semantic || ''}
                      onChange={(e) => updateKind(selectedId, { semantic: e.target.value || undefined } as Partial<ResolvedKindDef>)}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-gray-100 text-sm focus:outline-none focus:border-blue-500"
                    >
                      <option value="">None</option>
                      <option value="containment">Containment (parent/child)</option>
                      <option value="implementation">Implementation (code → architecture)</option>
                    </select>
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
                      return <p className="text-sm text-gray-600 italic">No fields apply to this edge kind.</p>;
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
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-600 text-sm">
              Select an edge kind to edit
            </div>
          )
        }
      />
      {showAdd && (
        <AddItemDialog
          title="Add Edge Kind"
          placeholder="e.g. depends_on, sends_to..."
          existingIds={Object.keys(draft.edgeKinds)}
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
