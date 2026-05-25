import { create } from 'zustand';
import type { ResolvedSchema } from '../types/schema';
import type { Profile } from '../types/archigraph';
import { parseSchemaYaml } from '../lib/schema/parser';
import { resolveSchema } from '../lib/schema/resolver';
import { DEFAULT_SCHEMA_YAML } from '../data/defaultSchema';

interface SchemaState {
  schema: ResolvedSchema;
  // Alias for backward compatibility with useProfileStore
  profile: ResolvedSchema;
  rawYaml: string;
  parseErrors: string[];

  // Actions
  loadSchema: (content: string) => void;
  loadDefaultSchema: () => void;
  loadFromProfile: (profile: Profile) => void;
  // Alias for backward compatibility
  updateProfile: () => void;
}

// Parse and resolve the default schema on module load
function createDefaultSchema(): ResolvedSchema {
  const parsed = parseSchemaYaml(DEFAULT_SCHEMA_YAML);
  return resolveSchema(parsed);
}

const defaultSchema = createDefaultSchema();

export const useSchemaStore = create<SchemaState>((set) => ({
  schema: defaultSchema,
  // Alias for backward compatibility
  profile: defaultSchema,
  rawYaml: DEFAULT_SCHEMA_YAML,
  parseErrors: [],

  loadSchema: (content: string) => {
    try {
      const parsed = parseSchemaYaml(content);
      const resolved = resolveSchema(parsed);
      set({
        schema: resolved,
        profile: resolved,
        rawYaml: content,
        parseErrors: [],
      });
    } catch (error) {
      set({
        parseErrors: [(error as Error).message],
      });
    }
  },

  loadDefaultSchema: () => {
    set({
      schema: defaultSchema,
      profile: defaultSchema,
      rawYaml: DEFAULT_SCHEMA_YAML,
      parseErrors: [],
    });
  },

  /**
   * Load schema from an embedded profile (for backward compatibility)
   * Converts Profile format to Schema format
   */
  loadFromProfile: (profile: Profile) => {
    try {
      // Convert profile to schema format
      const schema = {
        schemaVersion: '1.0',
        meta: {
          name: profile.customer || 'Embedded Profile',
          description: profile.description || '',
          version: profile.version || '0.0.0',
          customer: profile.customer || 'default',
        },
        layers: profile.layers,
        nodeKinds: profile.nodeKinds || {},
        edgeKinds: profile.edgeKinds || {},
        connectionRules: {}, // Profiles don't have connection rules
        fields: profile.fields || {},
        validation: profile.validation || {},
        schemas: profile.schemas || {},
        forms: profile.forms || {},
        ui: profile.ui || {},
        aiPrompt: undefined,
      };

      const resolved = resolveSchema(schema);
      set({
        schema: resolved,
        profile: resolved,
        rawYaml: '', // No YAML for embedded profiles
        parseErrors: [],
      });
    } catch (error) {
      set({
        parseErrors: [(error as Error).message],
      });
    }
  },

  // No-op for backward compatibility - schema is now loaded when document changes
  updateProfile: () => {},
}));
