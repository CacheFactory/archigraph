/**
 * @deprecated Use types from './schema' instead.
 * This file is kept for backward compatibility.
 */

// Re-export schema types with legacy names
export type {
  ResolvedSchema as ResolvedProfile,
  ResolvedLayerDef,
  ResolvedKindDef,
  ResolvedKindUI,
  ResolvedFieldDef,
  ResolvedAppliesTo,
  ResolvedFieldUI,
  FieldContext,
  WIDGET_TYPE_MAP,
  CYTOSCAPE_SHAPES,
} from './schema';

// Re-export base types from archigraph
export type {
  Profile,
  LayerDef,
  KindDef,
  FieldDef,
  FormLayout,
  ValidationHints,
  SchemaBundle,
} from './archigraph';
