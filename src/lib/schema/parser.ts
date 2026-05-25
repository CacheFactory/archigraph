import * as yaml from 'js-yaml';
import type { ArchiGraphSchema, ConnectionRules, ResolvedSchema } from '../../types/schema';

/**
 * Parse a schema YAML string into an ArchiGraphSchema object
 */
export function parseSchemaYaml(content: string): ArchiGraphSchema {
  const raw = yaml.load(content);

  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid schema: must be a YAML object');
  }

  const parsed = raw as Record<string, unknown>;

  // Validate required fields
  if (!parsed.schemaVersion) {
    throw new Error('Invalid schema: schemaVersion is required');
  }

  if (!parsed.layers || typeof parsed.layers !== 'object') {
    throw new Error('Invalid schema: layers is required and must be an object');
  }

  // Provide defaults for optional fields
  const schema: ArchiGraphSchema = {
    schemaVersion: parsed.schemaVersion as string,
    meta: (parsed.meta || {}) as ArchiGraphSchema['meta'],
    layers: parsed.layers as ArchiGraphSchema['layers'],
    nodeKinds: (parsed.nodeKinds || {}) as ArchiGraphSchema['nodeKinds'],
    edgeKinds: (parsed.edgeKinds || {}) as ArchiGraphSchema['edgeKinds'],
    connectionRules: (parsed.connectionRules || {}) as ArchiGraphSchema['connectionRules'],
    fields: (parsed.fields || {}) as ArchiGraphSchema['fields'],
    validation: (parsed.validation || {}) as ArchiGraphSchema['validation'],
    schemas: (parsed.schemas || {}) as ArchiGraphSchema['schemas'],
    forms: (parsed.forms || {}) as ArchiGraphSchema['forms'],
    ui: (parsed.ui || {}) as ArchiGraphSchema['ui'],
    aiPrompt: (parsed.aiPrompt as string) || undefined,
  };

  return schema;
}

/**
 * Validate connection rules format
 */
export function validateConnectionRules(rules: ConnectionRules): string[] {
  const errors: string[] = [];

  for (const [edgeKind, ruleList] of Object.entries(rules)) {
    if (!Array.isArray(ruleList)) {
      errors.push(`Connection rules for edge kind "${edgeKind}" must be an array`);
      continue;
    }

    for (let i = 0; i < ruleList.length; i++) {
      const rule = ruleList[i];
      if (!rule.from || !Array.isArray(rule.from)) {
        errors.push(`Connection rule ${i} for "${edgeKind}" missing or invalid "from" array`);
      }
      if (!rule.to || !Array.isArray(rule.to)) {
        errors.push(`Connection rule ${i} for "${edgeKind}" missing or invalid "to" array`);
      }
    }
  }

  return errors;
}

/**
 * Serialize a ResolvedSchema back to YAML format
 */
export function serializeSchema(schema: ResolvedSchema): string {
  // Convert ResolvedSchema back to plain object for YAML serialization
  // We build a plain object to avoid type constraints since we're just serializing
  const layers: Record<string, Record<string, unknown>> = {};
  for (const [id, layer] of Object.entries(schema.layers)) {
    layers[id] = {
      label: layer.label,
      description: layer.description,
      order: layer.order,
      defaultVisible: layer.defaultVisible,
      ui: layer.ui,
    };
  }

  const nodeKinds: Record<string, Record<string, unknown>> = {};
  for (const [id, kind] of Object.entries(schema.nodeKinds)) {
    const entry: Record<string, unknown> = {
      label: kind.label,
      description: kind.description,
      defaultVisible: kind.defaultVisible,
      ui: kind.ui,
    };
    if (kind.recursive) {
      entry.recursive = true;
    }
    if (kind.implementable) {
      entry.implementable = true;
    }
    if (kind.buildPrompt) {
      entry.buildPrompt = kind.buildPrompt;
    }
    if (kind.semantic) {
      entry.semantic = kind.semantic;
    }
    nodeKinds[id] = entry;
  }

  const edgeKinds: Record<string, Record<string, unknown>> = {};
  for (const [id, kind] of Object.entries(schema.edgeKinds)) {
    const entry: Record<string, unknown> = {
      label: kind.label,
      description: kind.description,
      defaultVisible: kind.defaultVisible,
      ui: kind.ui,
    };
    if (kind.semantic) {
      entry.semantic = kind.semantic;
    }
    edgeKinds[id] = entry;
  }

  const fields: Record<string, Record<string, unknown>> = {};
  for (const [key, field] of Object.entries(schema.fields)) {
    fields[key] = {
      type: field.type,
      label: field.label,
      description: field.description,
      required: field.required,
      readOnly: field.readOnly,
      default: field.default,
      enum: field.enum,
      format: field.format,
      path: field.path,
      appliesTo: {
        nodes: field.appliesTo.nodes,
        edges: field.appliesTo.edges,
        nodeKinds: field.appliesTo.nodeKinds,
        edgeKinds: field.appliesTo.edgeKinds,
        layers: field.appliesTo.layers,
      },
      ui: field.ui,
    };
  }

  const schemaObj: Record<string, unknown> = {
    schemaVersion: schema.schemaVersion,
    meta: {
      name: schema.meta.name,
      description: schema.meta.description,
      version: schema.meta.version,
      customer: schema.meta.customer,
    },
    layers,
    nodeKinds,
    edgeKinds,
    connectionRules: schema.connectionRules,
    fields,
    validation: schema.validation,
    schemas: schema.schemas,
    forms: {
      nodesByKind: schema.forms.nodesByKind,
      edgesByKind: schema.forms.edgesByKind,
    },
  };

  if (schema.aiPrompt) {
    schemaObj.aiPrompt = schema.aiPrompt;
  }

  return yaml.dump(schemaObj, {
    indent: 2,
    lineWidth: 120,
    noRefs: true,
    sortKeys: false,
  });
}
