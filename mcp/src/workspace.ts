import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseYaml } from '../../src/lib/yaml/parser';
import { parseSchemaYaml } from '../../src/lib/schema/parser';
import { applyOperations, type EditOperation, type ApplyResult } from '../../src/lib/ai/operations';
import type { ArchiGraphDocument } from '../../src/types/archigraph';
import type { ArchiGraphSchema } from '../../src/types/schema';

// All file IO is synchronous so concurrent tool calls can't interleave a
// read with another handler's write. JS is single-threaded — a sync block
// is atomic.
export class Workspace {
  readonly root: string;
  readonly archigraphPath: string;
  readonly schemaPath: string;
  readonly implementationsDir: string;

  constructor(root: string) {
    this.root = resolve(root);
    this.archigraphPath = join(this.root, 'archigraph.yaml');
    this.schemaPath = join(this.root, 'schema.yaml');
    this.implementationsDir = join(this.root, 'implementations');

    if (!existsSync(this.archigraphPath)) {
      throw new Error(`No archigraph.yaml found at ${this.archigraphPath}`);
    }
  }

  readDocument(): ArchiGraphDocument {
    return parseYaml(readFileSync(this.archigraphPath, 'utf-8'));
  }

  readRaw(): string {
    return readFileSync(this.archigraphPath, 'utf-8');
  }

  readSchema(): ArchiGraphSchema | null {
    if (!existsSync(this.schemaPath)) return null;
    return parseSchemaYaml(readFileSync(this.schemaPath, 'utf-8'));
  }

  applyOps(ops: EditOperation[]): ApplyResult {
    const raw = readFileSync(this.archigraphPath, 'utf-8');
    const result = applyOperations(raw, ops);
    if (result.applied > 0) {
      writeFileSync(this.archigraphPath, result.yaml, 'utf-8');
    }
    return result;
  }
}
