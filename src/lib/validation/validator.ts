import Ajv from 'ajv';
import type { Node, Edge, ValidationError } from '../../types/archigraph';
import type { ResolvedSchema } from '../../types/schema';
import { getFieldValue, getRequiredFields, getRecommendedFields } from '../schema/fieldResolver';
import { validateEdgeConnection } from './connectionValidator';

const ajv = new Ajv({ allErrors: true, strict: false });

/**
 * Validate a node against the schema
 */
export function validateNode(
  node: Node,
  schema: ResolvedSchema
): ValidationError[] {
  const errors: ValidationError[] = [];

  // Check required core fields
  if (!node.id) {
    errors.push({
      path: 'id',
      message: 'ID is required',
      field: 'id',
      entityType: 'node',
      entityId: node.id || 'unknown',
      severity: 'error',
    });
  }

  if (!node.kind) {
    errors.push({
      path: 'kind',
      message: 'Kind is required',
      field: 'kind',
      entityType: 'node',
      entityId: node.id || 'unknown',
      severity: 'error',
    });
  }

  if (!node.layer) {
    errors.push({
      path: 'layer',
      message: 'Layer is required',
      field: 'layer',
      entityType: 'node',
      entityId: node.id || 'unknown',
      severity: 'error',
    });
  }

  // Check schema-defined required fields
  const requiredFields = getRequiredFields(schema, 'node', node.kind);
  for (const fieldKey of requiredFields) {
    const fieldDef = schema.fields[fieldKey];
    if (fieldDef) {
      const value = getFieldValue(node as Record<string, unknown>, fieldDef);
      if (value === undefined || value === null || value === '') {
        errors.push({
          path: fieldDef.path || fieldKey,
          message: `${fieldDef.label || fieldKey} is required`,
          field: fieldKey,
          entityType: 'node',
          entityId: node.id,
          severity: 'error',
        });
      }
    }
  }

  // Check recommended fields (warnings)
  const recommendedFields = getRecommendedFields(schema, 'node', node.kind);
  for (const fieldKey of recommendedFields) {
    const fieldDef = schema.fields[fieldKey];
    if (fieldDef) {
      const value = getFieldValue(node as Record<string, unknown>, fieldDef);
      if (value === undefined || value === null || value === '') {
        errors.push({
          path: fieldDef.path || fieldKey,
          message: `${fieldDef.label || fieldKey} is recommended`,
          field: fieldKey,
          entityType: 'node',
          entityId: node.id,
          severity: 'warning',
        });
      }
    }
  }

  // Validate against JSON Schema if defined
  const nodeId = node.id;
  const schemasBundle = schema.schemas;
  const nodeSchema = schemasBundle.nodesByKind?.[node.kind];
  if (nodeSchema) {
    try {
      const validate = ajv.compile(nodeSchema);
      const valid = validate(node);
      if (!valid && validate.errors) {
        for (const ajvError of validate.errors) {
          errors.push({
            path: ajvError.instancePath || ajvError.schemaPath,
            message: ajvError.message || 'Schema validation failed',
            entityType: 'node',
            entityId: nodeId,
            severity: 'error',
          });
        }
      }
    } catch {
      // Skip schema validation if compilation fails
    }
  }

  return errors;
}

/**
 * Validate an edge against the schema
 */
export function validateEdge(
  edge: Edge,
  index: number,
  schema: ResolvedSchema,
  nodeIds: Set<string>,
  nodes: Node[]
): ValidationError[] {
  const errors: ValidationError[] = [];
  const edgeId = `edge-${index}`;

  // Check required core fields
  if (!edge.kind) {
    errors.push({
      path: 'kind',
      message: 'Kind is required',
      field: 'kind',
      entityType: 'edge',
      entityId: edgeId,
      severity: 'error',
    });
  }

  if (!edge.from) {
    errors.push({
      path: 'from',
      message: 'From is required',
      field: 'from',
      entityType: 'edge',
      entityId: edgeId,
      severity: 'error',
    });
  } else if (!nodeIds.has(edge.from)) {
    errors.push({
      path: 'from',
      message: `Node "${edge.from}" not found`,
      field: 'from',
      entityType: 'edge',
      entityId: edgeId,
      severity: 'error',
    });
  }

  if (!edge.to) {
    errors.push({
      path: 'to',
      message: 'To is required',
      field: 'to',
      entityType: 'edge',
      entityId: edgeId,
      severity: 'error',
    });
  } else if (!nodeIds.has(edge.to)) {
    errors.push({
      path: 'to',
      message: `Node "${edge.to}" not found`,
      field: 'to',
      entityType: 'edge',
      entityId: edgeId,
      severity: 'error',
    });
  }

  // Validate connection rules (strict enforcement)
  if (edge.kind && edge.from && edge.to) {
    const connectionErrors = validateEdgeConnection(edge, index, nodes, schema);
    errors.push(...connectionErrors);
  }

  // Check schema-defined required fields
  const requiredFields = getRequiredFields(schema, 'edge', edge.kind);
  for (const fieldKey of requiredFields) {
    const fieldDef = schema.fields[fieldKey];
    if (fieldDef) {
      const value = getFieldValue(edge as Record<string, unknown>, fieldDef);
      if (value === undefined || value === null || value === '') {
        errors.push({
          path: fieldDef.path || fieldKey,
          message: `${fieldDef.label || fieldKey} is required`,
          field: fieldKey,
          entityType: 'edge',
          entityId: edgeId,
          severity: 'error',
        });
      }
    }
  }

  // Check recommended fields (warnings)
  const recommendedFields = getRecommendedFields(schema, 'edge', edge.kind);
  for (const fieldKey of recommendedFields) {
    const fieldDef = schema.fields[fieldKey];
    if (fieldDef) {
      const value = getFieldValue(edge as Record<string, unknown>, fieldDef);
      if (value === undefined || value === null || value === '') {
        errors.push({
          path: fieldDef.path || fieldKey,
          message: `${fieldDef.label || fieldKey} is recommended`,
          field: fieldKey,
          entityType: 'edge',
          entityId: edgeId,
          severity: 'warning',
        });
      }
    }
  }

  // Validate against JSON Schema if defined
  const edgeSchema = schema.schemas.edgesByKind?.[edge.kind];
  if (edgeSchema) {
    try {
      const validate = ajv.compile(edgeSchema);
      const valid = validate(edge);
      if (!valid && validate.errors) {
        for (const ajvError of validate.errors) {
          errors.push({
            path: ajvError.instancePath || ajvError.schemaPath,
            message: ajvError.message || 'Schema validation failed',
            entityType: 'edge',
            entityId: edgeId,
            severity: 'error',
          });
        }
      }
    } catch {
      // Skip schema validation if compilation fails
    }
  }

  return errors;
}

/**
 * Validate entire document
 */
export function validateDocument(
  nodes: Node[],
  edges: Edge[],
  schema: ResolvedSchema
): ValidationError[] {
  const errors: ValidationError[] = [];
  const nodeIds = new Set(nodes.map((n) => n.id));

  // Validate nodes
  for (const node of nodes) {
    errors.push(...validateNode(node, schema));
  }

  // Validate edges (pass nodes for connection validation)
  for (let i = 0; i < edges.length; i++) {
    errors.push(...validateEdge(edges[i], i, schema, nodeIds, nodes));
  }

  return errors;
}

/**
 * Get errors for a specific entity
 */
export function getErrorsForEntity(
  errors: ValidationError[],
  entityType: 'node' | 'edge',
  entityId: string
): ValidationError[] {
  return errors.filter(
    (e) => e.entityType === entityType && e.entityId === entityId
  );
}

/**
 * Count errors by severity
 */
export function countBySeverity(errors: ValidationError[]): {
  errors: number;
  warnings: number;
} {
  let errorCount = 0;
  let warningCount = 0;

  for (const error of errors) {
    if (error.severity === 'error') {
      errorCount++;
    } else {
      warningCount++;
    }
  }

  return { errors: errorCount, warnings: warningCount };
}
