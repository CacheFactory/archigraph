import * as yaml from 'js-yaml';

/**
 * Attempt to sanitize AI-generated YAML that may have unquoted strings
 * containing YAML-special characters ({, }, :, etc.).
 *
 * Strategy: parse → dump round-trip. If the YAML parses, js-yaml's dump
 * will properly quote any problematic values. If it doesn't parse, try
 * line-level fixes for common AI mistakes before parsing again.
 */
export function sanitizeYaml(raw: string): string {
  // First, try a clean parse — if it works, round-trip to normalize quoting
  try {
    const doc = yaml.load(raw);
    if (doc && typeof doc === 'object') {
      return yaml.dump(doc, {
        indent: 2,
        lineWidth: 120,
        noRefs: true,
        sortKeys: false,
        quotingType: '"',
        forceQuotes: false,
      });
    }
    return raw;
  } catch {
    // Parse failed — try to fix common issues
  }

  const fixed = fixUnquotedValues(raw);

  // Try parsing again after fixes
  try {
    const doc = yaml.load(fixed);
    if (doc && typeof doc === 'object') {
      return yaml.dump(doc, {
        indent: 2,
        lineWidth: 120,
        noRefs: true,
        sortKeys: false,
        quotingType: '"',
        forceQuotes: false,
      });
    }
  } catch {
    // Still broken — return the fixed text and let the caller handle the error
  }

  return fixed;
}

/**
 * Fix lines where a scalar value contains unquoted YAML-special characters.
 * Targets the pattern:  `key: value containing { or } or : `
 * Only fixes lines that look like `key: unquoted_value` (not flow mappings or sequences).
 */
function fixUnquotedValues(raw: string): string {
  const lines = raw.split('\n');
  const result: string[] = [];

  for (const line of lines) {
    // Skip comments, blank lines, lines that are already quoted, and sequence items without keys
    const trimmed = line.trimStart();
    if (
      !trimmed ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('---') ||
      trimmed.startsWith('...')
    ) {
      result.push(line);
      continue;
    }

    // Match: `  key: value` where value is unquoted and contains { or } or unbalanced :
    const match = line.match(/^(\s*(?:-\s+)?[\w.]+:\s+)(.+)$/);
    if (match) {
      const [, prefix, value] = match;
      // Only fix if value is unquoted and contains problematic chars
      if (
        !value.startsWith('"') &&
        !value.startsWith("'") &&
        !value.startsWith('[') &&
        !value.startsWith('|') &&
        !value.startsWith('>') &&
        needsQuoting(value)
      ) {
        const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        result.push(`${prefix}"${escaped}"`);
        continue;
      }
    }

    result.push(line);
  }

  return result.join('\n');
}

/**
 * Check if a YAML scalar value needs quoting due to special characters.
 */
function needsQuoting(value: string): boolean {
  // Contains flow indicators that could be misinterpreted
  if (/[{}]/.test(value)) return true;
  // Contains colon-space which YAML interprets as key-value
  if (/:\s/.test(value)) return true;
  return false;
}
