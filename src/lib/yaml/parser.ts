import * as yaml from 'js-yaml';
import type { ArchiGraphDocument } from '../../types';
import { generateUid } from '../uid';

export function parseYaml(content: string): ArchiGraphDocument {
  const doc = yaml.load(content) as ArchiGraphDocument;

  // Validate required fields
  if (!doc || typeof doc !== 'object') {
    throw new Error('Invalid YAML: document must be an object');
  }

  if (!doc.archigraph) {
    throw new Error('Invalid ArchiGraph document: missing "archigraph" version field');
  }

  // Ensure arrays exist
  doc.nodes = doc.nodes || [];
  doc.edges = doc.edges || [];
  doc.views = doc.views || [];
  doc.rules = doc.rules || [];

  // Ensure every node and edge has a uuid
  for (const node of doc.nodes) {
    if (!node.uuid) {
      node.uuid = generateUid();
    }
  }
  for (const edge of doc.edges) {
    if (!edge.uuid) {
      edge.uuid = generateUid();
    }
  }

  return doc;
}

export function serializeYaml(doc: ArchiGraphDocument): string {
  return yaml.dump(doc, {
    indent: 2,
    lineWidth: 120,
    noRefs: true,
    sortKeys: false,
    quotingType: '"',
    forceQuotes: false,
  });
}

export interface ValidationResult {
  errors: string[];   // Hard errors — structural problems that may break the app
  warnings: string[]; // Soft warnings — stale references, missing definitions
}

export function validateDocument(doc: ArchiGraphDocument): string[] {
  const { errors, warnings } = validateDocumentDetailed(doc);
  return [...errors, ...warnings];
}

export function validateDocumentDetailed(doc: ArchiGraphDocument): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check version
  if (doc.archigraph !== '0.3') {
    warnings.push(`Unsupported version: ${doc.archigraph}. Expected: 0.3`);
  }

  const layersUsed = new Set<string>();
  const nodeKindsUsed = new Set<string>();
  const edgeKindsUsed = new Set<string>();
  const nodeIds = new Set<string>();

  // Collect all node IDs and validate nodes
  for (const node of doc.nodes) {
    try {
      if (!node.id) {
        errors.push('Node is missing required "id" field');
        continue;
      }
      if (nodeIds.has(node.id)) {
        warnings.push(`Duplicate node id: ${node.id}`);
      }
      nodeIds.add(node.id);

      if (!node.kind) {
        errors.push(`Node ${node.id} is missing required "kind" field`);
      } else {
        nodeKindsUsed.add(node.kind);
      }

      if (!node.layer) {
        errors.push(`Node ${node.id} is missing required "layer" field`);
      } else {
        layersUsed.add(node.layer);
      }
    } catch (err) {
      warnings.push(`Error validating node ${node.id || '(unknown)'}: ${(err as Error).message}`);
    }
  }

  // Validate edges
  for (const edge of doc.edges) {
    try {
      if (!edge.kind) {
        errors.push('Edge is missing required "kind" field');
      } else {
        edgeKindsUsed.add(edge.kind);
      }

      if (!edge.from) {
        errors.push('Edge is missing required "from" field');
      } else if (!nodeIds.has(edge.from)) {
        warnings.push(`Edge references unknown node: ${edge.from}`);
      }

      if (!edge.to) {
        errors.push('Edge is missing required "to" field');
      } else if (!nodeIds.has(edge.to)) {
        warnings.push(`Edge references unknown node: ${edge.to}`);
      }

      if (edge.layer) {
        layersUsed.add(edge.layer);
      }
    } catch (err) {
      warnings.push(`Error validating edge: ${(err as Error).message}`);
    }
  }

  // Validate views reference existing nodes
  for (const view of doc.views || []) {
    try {
      if (!view.id) {
        warnings.push('View is missing required "id" field');
      }
      if (!view.name) {
        warnings.push(`View ${view.id || 'unknown'} is missing required "name" field`);
      }

      // Check included nodes exist — just warn, don't block
      for (const nodeId of view.include?.nodes || []) {
        if (!nodeIds.has(nodeId)) {
          warnings.push(`View ${view.id} references unknown node: ${nodeId}`);
        }
      }
    } catch (err) {
      warnings.push(`Error validating view ${view.id || '(unknown)'}: ${(err as Error).message}`);
    }
  }

  // Check profile defines used layers/kinds
  try {
    if (doc.profile) {
      for (const layer of layersUsed) {
        if (!doc.profile.layers[layer]) {
          warnings.push(`Layer "${layer}" used but not defined in profile.layers`);
        }
      }
    }
  } catch (err) {
    warnings.push(`Error validating profile: ${(err as Error).message}`);
  }

  return { errors, warnings };
}
