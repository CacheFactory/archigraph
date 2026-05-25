import { parseYaml, validateDocumentDetailed } from '../yaml/parser';
import { parseSchemaYaml } from '../schema/parser';
import { sanitizeYaml } from '../yaml/sanitize';

export function validateArchigraphYaml(yaml: string): { valid: boolean; sanitized?: string; errors: string[]; warnings: string[] } {
  // Try parsing as-is first
  try {
    const doc = parseYaml(yaml);
    const { errors, warnings } = validateDocumentDetailed(doc);
    return { valid: errors.length === 0, errors, warnings };
  } catch {
    // Parse failed — try sanitizing
  }

  // Sanitize and retry
  const sanitized = sanitizeYaml(yaml);
  try {
    const doc = parseYaml(sanitized);
    const { errors, warnings } = validateDocumentDetailed(doc);
    if (errors.length === 0) {
      return { valid: true, sanitized, errors: [], warnings: [...warnings, 'YAML was auto-corrected (unquoted special characters)'] };
    }
    return { valid: false, errors, warnings };
  } catch (err) {
    return { valid: false, errors: [(err as Error).message], warnings: [] };
  }
}

export function validateSchemaYaml(yaml: string): { valid: boolean; sanitized?: string; errors: string[]; warnings: string[] } {
  // Try parsing as-is first
  try {
    parseSchemaYaml(yaml);
    return { valid: true, errors: [], warnings: [] };
  } catch {
    // Parse failed — try sanitizing
  }

  // Sanitize and retry
  const sanitized = sanitizeYaml(yaml);
  try {
    parseSchemaYaml(sanitized);
    return { valid: true, sanitized, errors: [], warnings: ['YAML was auto-corrected (unquoted special characters)'] };
  } catch (err) {
    return { valid: false, errors: [(err as Error).message], warnings: [] };
  }
}
