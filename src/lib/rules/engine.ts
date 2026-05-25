import type { Node, Edge, Rule, RuleViolation } from '../../types/archigraph';
import { getNestedValue } from '../schema/fieldResolver';

/**
 * Evaluate all rules against the document
 */
export function evaluateRules(
  nodes: Node[],
  edges: Edge[],
  rules: Rule[]
): RuleViolation[] {
  const violations: RuleViolation[] = [];

  for (const rule of rules) {
    // Evaluate against nodes if rule matches nodes
    if (rule.match.node_kind) {
      const matchingNodes = nodes.filter((node) => {
        if (rule.match.node_kind && node.kind !== rule.match.node_kind) {
          return false;
        }
        if (rule.match.layer && node.layer !== rule.match.layer) {
          return false;
        }
        return true;
      });

      for (const node of matchingNodes) {
        const violation = evaluateWhereClause(node, rule);
        if (violation) {
          violations.push({
            ruleId: rule.id,
            ruleName: rule.name,
            severity: rule.severity,
            entityType: 'node',
            entityId: node.id,
            message: `${rule.name}: ${violation}`,
          });
        }
      }
    }

    // Evaluate against edges if rule matches edges
    if (rule.match.edge_kind) {
      const matchingEdges = edges.filter((edge) => {
        if (rule.match.edge_kind && edge.kind !== rule.match.edge_kind) {
          return false;
        }
        if (rule.match.layer && edge.layer !== rule.match.layer) {
          return false;
        }
        return true;
      });

      for (let i = 0; i < matchingEdges.length; i++) {
        const edge = matchingEdges[i];
        const violation = evaluateWhereClause(edge, rule);
        if (violation) {
          violations.push({
            ruleId: rule.id,
            ruleName: rule.name,
            severity: rule.severity,
            entityType: 'edge',
            entityId: `${edge.from}->${edge.to}`,
            message: `${rule.name}: ${violation}`,
          });
        }
      }
    }
  }

  return violations;
}

/**
 * Evaluate the "where" clause of a rule against an entity
 * Returns null if rule passes, or an error message if it fails
 */
function evaluateWhereClause(
  entity: Record<string, unknown>,
  rule: Rule
): string | null {
  if (!rule.where) {
    return null; // No where clause means rule always passes
  }

  for (const [path, expectedValue] of Object.entries(rule.where)) {
    const actualValue = getNestedValue(entity, path);

    // Handle special value "present" - check if field exists and is non-empty
    if (expectedValue === 'present') {
      if (
        actualValue === undefined ||
        actualValue === null ||
        actualValue === ''
      ) {
        return `Field "${path}" must be present`;
      }
      continue;
    }

    // Handle special value "absent" - check if field is missing or empty
    if (expectedValue === 'absent') {
      if (
        actualValue !== undefined &&
        actualValue !== null &&
        actualValue !== ''
      ) {
        return `Field "${path}" must be absent`;
      }
      continue;
    }

    // Handle arrays (value must be in array)
    if (Array.isArray(expectedValue)) {
      if (!expectedValue.includes(actualValue)) {
        return `Field "${path}" must be one of: ${expectedValue.join(', ')}`;
      }
      continue;
    }

    // Handle objects (recursive check)
    if (typeof expectedValue === 'object' && expectedValue !== null) {
      // For objects, we check if all keys match
      const objExpected = expectedValue as Record<string, unknown>;
      for (const [subKey, subValue] of Object.entries(objExpected)) {
        const fullPath = `${path}.${subKey}`;
        const subActual = getNestedValue(entity, fullPath);

        if (subValue === 'present') {
          if (subActual === undefined || subActual === null || subActual === '') {
            return `Field "${fullPath}" must be present`;
          }
        } else if (subActual !== subValue) {
          return `Field "${fullPath}" must be ${subValue}, got ${subActual}`;
        }
      }
      continue;
    }

    // Direct comparison
    if (actualValue !== expectedValue) {
      // If rule requires a specific value but entity doesn't have it,
      // this is a violation
      return `Field "${path}" must be ${expectedValue}, got ${actualValue}`;
    }
  }

  return null; // All conditions passed
}

/**
 * Get violations for a specific entity
 */
export function getViolationsForEntity(
  violations: RuleViolation[],
  entityType: 'node' | 'edge',
  entityId: string
): RuleViolation[] {
  return violations.filter(
    (v) => v.entityType === entityType && v.entityId === entityId
  );
}

/**
 * Count violations by severity
 */
export function countViolationsBySeverity(violations: RuleViolation[]): {
  errors: number;
  warnings: number;
  info: number;
} {
  let errors = 0;
  let warnings = 0;
  let info = 0;

  for (const v of violations) {
    switch (v.severity) {
      case 'error':
        errors++;
        break;
      case 'warning':
        warnings++;
        break;
      case 'info':
        info++;
        break;
    }
  }

  return { errors, warnings, info };
}
