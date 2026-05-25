import { create } from 'zustand';
import type { SchemaEntry, DocumentEntry } from '../types/workspace';
import { DEFAULT_SCHEMA_YAML } from '../data/defaultSchema';
import { DEFAULT_YAML } from '../data/defaultDocument';
import { DEFAULT_SUB_ARCHIGRAPH_YAML } from '../data/defaultSubArchigraph';

const DEFAULT_SCHEMA_ID = 'default';
const DEFAULT_DOC_ID = 'default-doc';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

interface WorkspaceState {
  schemas: SchemaEntry[];
  documents: Record<string, DocumentEntry[]>; // keyed by schemaId
  schemaYamls: Record<string, string>;
  documentYamls: Record<string, string>; // keyed by `${schemaId}:${docId}`
  subArchigraphYamls: Record<string, string>; // keyed by `${schemaId}:${docId}:${path.join('.')}`

  // Schema CRUD
  createSchema: (name: string, description: string, yaml?: string) => string;
  deleteSchema: (id: string) => void;
  updateSchemaEntry: (id: string, updates: Partial<Pick<SchemaEntry, 'name' | 'description'>>) => void;
  getSchemaYaml: (id: string) => string | null;
  saveSchemaYaml: (id: string, yaml: string) => void;

  // Document CRUD
  createDocument: (schemaId: string, name: string, description: string, yaml?: string) => string;
  deleteDocument: (schemaId: string, docId: string) => void;
  updateDocumentEntry: (schemaId: string, docId: string, updates: Partial<Pick<DocumentEntry, 'name' | 'description'>>) => void;
  getDocumentYaml: (schemaId: string, docId: string) => string | null;
  saveDocumentYaml: (schemaId: string, docId: string, yaml: string) => void;
  getDocuments: (schemaId: string) => DocumentEntry[];

  // Sub-archigraph CRUD
  getSubArchigraphYaml: (schemaId: string, docId: string, path: string[]) => string | null;
  saveSubArchigraphYaml: (schemaId: string, docId: string, path: string[], yaml: string) => void;
  hasSubArchigraph: (schemaId: string, docId: string, path: string[]) => boolean;

  // Init
  init: () => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  schemas: [],
  documents: {},
  schemaYamls: {},
  documentYamls: {},
  subArchigraphYamls: {},

  init: () => {
    const now = new Date().toISOString();

    const schemas: SchemaEntry[] = [
      {
        id: DEFAULT_SCHEMA_ID,
        name: 'FormForge SaaS Schema',
        description: 'Schema for the FormForge multi-tenant form builder platform',
        createdAt: now,
        updatedAt: now,
      },
    ];

    const docs: DocumentEntry[] = [
      {
        id: DEFAULT_DOC_ID,
        schemaId: DEFAULT_SCHEMA_ID,
        name: 'FormForge Platform Architecture',
        description: 'Multi-tenant online form builder SaaS architecture',
        createdAt: now,
        updatedAt: now,
      },
    ];

    const subKey = `${DEFAULT_SCHEMA_ID}:${DEFAULT_DOC_ID}:ui.form-editor`;

    set({
      schemas,
      documents: { [DEFAULT_SCHEMA_ID]: docs },
      schemaYamls: { [DEFAULT_SCHEMA_ID]: DEFAULT_SCHEMA_YAML },
      documentYamls: { [`${DEFAULT_SCHEMA_ID}:${DEFAULT_DOC_ID}`]: DEFAULT_YAML },
      subArchigraphYamls: { [subKey]: DEFAULT_SUB_ARCHIGRAPH_YAML },
    });
  },

  createSchema: (name, description, yaml) => {
    const id = generateId();
    const now = new Date().toISOString();
    const entry: SchemaEntry = { id, name, description, createdAt: now, updatedAt: now };

    const blankSchema = `schemaVersion: "1.0"\n\nmeta:\n  name: "${name}"\n  description: "${description}"\n\nlayers:\n  logical:\n    label: "Logical"\n    order: 10\n    ui: { color: "#9C27B0" }\n\nnodeKinds:\n  component:\n    label: "Component"\n    ui: { shape: "ellipse", color: "#9C27B0" }\n\nedgeKinds:\n  uses:\n    label: "Uses"\n    ui: { color: "#4CAF50" }\n`;

    const schemas = [...get().schemas, entry];
    const documents = { ...get().documents, [id]: [] };
    const schemaYamls = { ...get().schemaYamls, [id]: yaml || blankSchema };

    set({ schemas, documents, schemaYamls });
    return id;
  },

  deleteSchema: (id) => {
    const schemas = get().schemas.filter((s) => s.id !== id);
    const documents = { ...get().documents };
    const schemaYamls = { ...get().schemaYamls };
    const documentYamls = { ...get().documentYamls };
    const subArchigraphYamls = { ...get().subArchigraphYamls };

    // Remove all related entries
    const docs = documents[id] || [];
    for (const doc of docs) {
      const docKey = `${id}:${doc.id}`;
      delete documentYamls[docKey];
      // Remove sub-archigraphs for this doc
      for (const key of Object.keys(subArchigraphYamls)) {
        if (key.startsWith(`${docKey}:`)) {
          delete subArchigraphYamls[key];
        }
      }
    }
    delete documents[id];
    delete schemaYamls[id];

    set({ schemas, documents, schemaYamls, documentYamls, subArchigraphYamls });
  },

  updateSchemaEntry: (id, updates) => {
    const schemas = get().schemas.map((s) =>
      s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
    );
    set({ schemas });
  },

  getSchemaYaml: (id) => get().schemaYamls[id] ?? null,

  saveSchemaYaml: (id, yaml) => {
    const schemaYamls = { ...get().schemaYamls, [id]: yaml };
    const schemas = get().schemas.map((s) =>
      s.id === id ? { ...s, updatedAt: new Date().toISOString() } : s
    );
    set({ schemas, schemaYamls });
  },

  createDocument: (schemaId, name, description, yaml) => {
    const id = generateId();
    const now = new Date().toISOString();
    const entry: DocumentEntry = { id, schemaId, name, description, createdAt: now, updatedAt: now };

    const blankDoc = `archigraph: "0.3"\n\nmeta:\n  system: "${name}"\n  description: "${description}"\n\nnodes: []\nedges: []\n`;

    const docs = [...(get().documents[schemaId] || []), entry];
    const documents = { ...get().documents, [schemaId]: docs };
    const documentYamls = { ...get().documentYamls, [`${schemaId}:${id}`]: yaml || blankDoc };

    set({ documents, documentYamls });
    return id;
  },

  deleteDocument: (schemaId, docId) => {
    const docs = (get().documents[schemaId] || []).filter((d) => d.id !== docId);
    const documents = { ...get().documents, [schemaId]: docs };
    const documentYamls = { ...get().documentYamls };
    const subArchigraphYamls = { ...get().subArchigraphYamls };

    const docKey = `${schemaId}:${docId}`;
    delete documentYamls[docKey];
    for (const key of Object.keys(subArchigraphYamls)) {
      if (key.startsWith(`${docKey}:`)) {
        delete subArchigraphYamls[key];
      }
    }

    set({ documents, documentYamls, subArchigraphYamls });
  },

  updateDocumentEntry: (schemaId, docId, updates) => {
    const docs = (get().documents[schemaId] || []).map((d) =>
      d.id === docId ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d
    );
    const documents = { ...get().documents, [schemaId]: docs };
    set({ documents });
  },

  getDocumentYaml: (schemaId, docId) => get().documentYamls[`${schemaId}:${docId}`] ?? null,

  saveDocumentYaml: (schemaId, docId, yaml) => {
    const documentYamls = { ...get().documentYamls, [`${schemaId}:${docId}`]: yaml };
    const docs = (get().documents[schemaId] || []).map((d) =>
      d.id === docId ? { ...d, updatedAt: new Date().toISOString() } : d
    );
    const documents = { ...get().documents, [schemaId]: docs };
    set({ documents, documentYamls });
  },

  getDocuments: (schemaId) => get().documents[schemaId] || [],

  // Sub-archigraph CRUD
  getSubArchigraphYaml: (schemaId, docId, path) =>
    get().subArchigraphYamls[`${schemaId}:${docId}:${path.join('.')}`] ?? null,

  saveSubArchigraphYaml: (schemaId, docId, path, yaml) => {
    const subArchigraphYamls = {
      ...get().subArchigraphYamls,
      [`${schemaId}:${docId}:${path.join('.')}`]: yaml,
    };
    set({ subArchigraphYamls });
  },

  hasSubArchigraph: (schemaId, docId, path) =>
    `${schemaId}:${docId}:${path.join('.')}` in get().subArchigraphYamls,
}));
