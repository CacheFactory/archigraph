export const schemaTools = [
  {
    name: 'edit_schema',
    description:
      'Apply targeted edits to the ArchiGraph schema using setIn operations. Use for modifying layers, node kinds, edge kinds, fields, validation rules, or form layouts.\n\nPath syntax:\n- Dot-separated keys: "layers.newLayer"\n- "nodeKinds.newKind" to add/modify a node kind\n- "edgeKinds.newKind" to add/modify an edge kind\n- \'fields["x.my.field"]\' to add/modify a field (quote dotted keys)\n- "validation.requiredByNodeKind.myKind" to set required fields\n- "connectionRules.edgeKind" to set connection rules\n\nOperations:\n- set: Set/update a value at a path\n- add: Append a new item to an array at the path\n- remove: Remove an array item or delete an object key',
    input_schema: {
      type: 'object' as const,
      required: ['operations', 'summary'],
      properties: {
        operations: {
          type: 'array',
          description: 'List of setIn operations to apply in order',
          items: {
            type: 'object',
            required: ['op', 'path'],
            properties: {
              op: {
                type: 'string',
                enum: ['set', 'add', 'remove'],
                description: 'Operation type',
              },
              path: {
                type: 'string',
                description: 'Dot-path with optional [key=value] array selectors',
              },
              value: {
                description: 'The value to set or add (required for set/add, omit for remove)',
              },
            },
          },
        },
        summary: {
          type: 'string',
          description: 'A brief human-readable summary of what changed',
        },
      },
    },
  },
  {
    name: 'update_schema',
    description:
      'Replace the FULL ArchiGraph schema YAML. Use for large-scale restructuring or when building a schema from scratch. For smaller edits, prefer edit_schema.',
    input_schema: {
      type: 'object' as const,
      required: ['yaml', 'summary'],
      properties: {
        yaml: {
          type: 'string',
          description: 'The complete updated schema YAML document',
        },
        summary: {
          type: 'string',
          description: 'A brief human-readable summary of what changed',
        },
      },
    },
  },
];

export const aiTools = [
  {
    name: 'edit_archigraph',
    description:
      'Apply targeted edits to the ArchiGraph document using setIn operations. Preferred for adding, modifying, or removing individual nodes, edges, views, or properties. Each operation specifies a path and value.\n\nIMPORTANT: Reference nodes by their `id` field using nodes[id=...]. Reference edges by their `uuid` field using edges[uuid=...].\n\nPath syntax:\n- Dot-separated keys: "meta.system"\n- Node by ID: "nodes[id=svc.api]"\n- Nested after ID: "nodes[id=svc.api].x.security"\n- Edge by UUID: "edges[uuid=R4nWv8Hy]"\n- Quoted keys for dots: \'fields["x.aws.region"]\'\n\nOperations:\n- set: Set/update a value at a path (merges into existing object if target is an array item)\n- add: Append a new item to an array at the path (uuid is auto-assigned, do NOT include one)\n- remove: Remove a node by nodes[id=...] or edge by edges[uuid=...], or delete an object key',
    input_schema: {
      type: 'object' as const,
      required: ['operations', 'summary'],
      properties: {
        operations: {
          type: 'array',
          description: 'List of setIn operations to apply in order',
          items: {
            type: 'object',
            required: ['op', 'path'],
            properties: {
              op: {
                type: 'string',
                enum: ['set', 'add', 'remove'],
                description: 'Operation type',
              },
              path: {
                type: 'string',
                description: 'Dot-path using [id=...] for nodes, [uuid=...] for edges',
              },
              value: {
                description: 'The value to set or add (required for set/add, omit for remove)',
              },
            },
          },
        },
        summary: {
          type: 'string',
          description: 'A brief human-readable summary of what changed',
        },
      },
    },
  },
  {
    name: 'edit_schema',
    description:
      'Apply targeted edits to the ArchiGraph schema using setIn operations. Use for modifying layers, node kinds, edge kinds, fields, validation rules, or form layouts.\n\nPath syntax is the same as edit_archigraph. Common paths:\n- "layers.newLayer" to add/modify a layer\n- "nodeKinds.newKind" to add/modify a node kind\n- "edgeKinds.newKind" to add/modify an edge kind\n- \'fields["x.my.field"]\' to add/modify a field (quote dotted keys)\n- "validation.requiredByNodeKind.myKind" to set required fields',
    input_schema: {
      type: 'object' as const,
      required: ['operations', 'summary'],
      properties: {
        operations: {
          type: 'array',
          description: 'List of setIn operations to apply in order',
          items: {
            type: 'object',
            required: ['op', 'path'],
            properties: {
              op: {
                type: 'string',
                enum: ['set', 'add', 'remove'],
                description: 'Operation type',
              },
              path: {
                type: 'string',
                description: 'Dot-path with optional [key=value] array selectors',
              },
              value: {
                description: 'The value to set or add (required for set/add, omit for remove)',
              },
            },
          },
        },
        summary: {
          type: 'string',
          description: 'A brief human-readable summary of what changed',
        },
      },
    },
  },
  {
    name: 'update_archigraph',
    description:
      'Replace the FULL ArchiGraph YAML document. Only use this for large-scale restructuring where most of the document changes. For smaller edits, prefer edit_archigraph.',
    input_schema: {
      type: 'object' as const,
      required: ['yaml', 'summary'],
      properties: {
        yaml: {
          type: 'string',
          description: 'The complete updated ArchiGraph YAML document',
        },
        summary: {
          type: 'string',
          description: 'A brief human-readable summary of what changed',
        },
      },
    },
  },
  {
    name: 'update_schema',
    description:
      'Replace the FULL ArchiGraph schema YAML. Only use this for large-scale restructuring where most of the schema changes. For smaller edits, prefer edit_schema.',
    input_schema: {
      type: 'object' as const,
      required: ['yaml', 'summary'],
      properties: {
        yaml: {
          type: 'string',
          description: 'The complete updated schema YAML document',
        },
        summary: {
          type: 'string',
          description: 'A brief human-readable summary of what changed',
        },
      },
    },
  },
];
