import type { ResolvedSchema } from '../../types/schema';

// Using cytoscape.Stylesheet type would be too strict, so we use a simpler type
type CytoscapeStyle = {
  selector: string;
  style: Record<string, unknown>;
};

/**
 * Generate Cytoscape styles from a resolved profile
 */
export function generateStyles(schema: ResolvedSchema): CytoscapeStyle[] {
  const styles: CytoscapeStyle[] = [
    // Base node style
    {
      selector: 'node',
      style: {
        'label': 'data(label)',
        'text-valign': 'center',
        'text-halign': 'center',
        'text-wrap': 'wrap',
        'text-max-width': '100px',
        'font-size': '12px',
        'font-family': 'Inter, system-ui, sans-serif',
        'background-color': '#666666',
        'border-width': 2,
        'border-color': '#444444',
        'width': 80,
        'height': 80,
        'color': '#ffffff',
        'text-outline-width': 2,
        'text-outline-color': '#333333',
      },
    },

    // Base edge style
    {
      selector: 'edge',
      style: {
        'label': 'data(label)',
        'curve-style': 'bezier',
        'target-arrow-shape': 'none',
        'source-arrow-shape': 'none',
        'line-color': '#888888',
        'font-size': '13px',
        'font-family': 'Inter, system-ui, sans-serif',
        'text-rotation': 'autorotate',
        'text-margin-y': -10,
        'color': '#d4d4d4',
        'width': 2,
        'text-outline-width': 2,
        'text-outline-color': '#1a1a1a',
        'text-background-color': '#1a1a1a',
        'text-background-opacity': 0.7,
        'text-background-padding': '3px',
        'text-background-shape': 'roundrectangle',
      },
    },

    // Selected node
    {
      selector: 'node:selected',
      style: {
        'border-width': 4,
        'border-color': '#2196F3',
        'background-color': '#1976D2',
      },
    },

    // Selected edge
    {
      selector: 'edge:selected',
      style: {
        'line-color': '#2196F3',
        'width': 4,
        'color': '#ffffff',
      },
    },

    // Highlighted node (hover)
    {
      selector: 'node.highlighted',
      style: {
        'border-width': 3,
        'border-color': '#FFC107',
      },
    },

    // Hidden elements
    {
      selector: '.hidden',
      style: {
        'display': 'none',
      },
    },

    // Highlighted edge (connected to selected node)
    {
      selector: 'edge.highlighted',
      style: {
        'width': 4,
        'line-color': '#FFC107',
        'opacity': 1,
        'z-index': 10,
      },
    },

    // Highlighted neighbor node
    {
      selector: 'node.neighbor-highlighted',
      style: {
        'border-color': '#FFC107',
        'border-width': 3,
        'opacity': 1,
        'z-index': 10,
      },
    },

    // Faded elements (filtered out but visible)
    {
      selector: '.faded',
      style: {
        'opacity': 0.15,
      },
    },

    // Recursive node indicator (double border)
    {
      selector: 'node.recursive',
      style: {
        'border-style': 'double',
        'border-width': 6,
        'border-opacity': 0.9,
      },
    },

    // Implementable node indicator (dashed border)
    {
      selector: 'node.implementable',
      style: {
        'border-style': 'dashed',
        'border-width': 3,
        'border-opacity': 0.9,
      },
    },

    // Search match - highlighted node
    {
      selector: 'node.search-match',
      style: {
        'border-width': 4,
        'border-color': '#f59e0b',
        'overlay-color': '#f59e0b',
        'overlay-padding': 4,
        'overlay-opacity': 0.1,
        'z-index': 10,
      },
    },

    // Search match - highlighted edge
    {
      selector: 'edge.search-match',
      style: {
        'width': 4,
        'line-color': '#f59e0b',
        'opacity': 1,
        'z-index': 10,
      },
    },

    // Search dimmed - non-matching elements when search is active
    {
      selector: '.search-dimmed',
      style: {
        'opacity': 0.15,
      },
    },

    // Active Claude Code session indicator
    {
      selector: 'node.has-active-session',
      style: {
        'border-width': 4,
        'border-color': '#10b981', // emerald-500
        'overlay-color': '#10b981',
        'overlay-padding': 4,
        'overlay-opacity': 0.08,
      },
    },
  ];

  // Generate node kind styles
  for (const [kindId, kindDef] of Object.entries(schema.nodeKinds)) {
    const shape = mapShape(kindDef.ui.shape);
    const color = kindDef.ui.color;

    styles.push({
      selector: `node.${kindId}`,
      style: {
        'shape': shape,
        'background-color': color,
        'border-color': darkenColor(color),
      },
    });
  }

  // Generate edge kind styles using colors from schema
  for (const [kindId, kindDef] of Object.entries(schema.edgeKinds)) {
    const color = kindDef.ui.color || '#888888';

    styles.push({
      selector: `edge.${kindId}`,
      style: {
        'line-color': color,
      },
    });
  }

  // Layer colors are available from schema.layers[id].ui.color
  // Could add compound node styling here for layer grouping if needed

  return styles;
}

/**
 * Map ArchiGraph shape names to Cytoscape shapes
 */
function mapShape(shape: string): string {
  const shapeMap: Record<string, string> = {
    'ellipse': 'ellipse',
    'round-rectangle': 'round-rectangle',
    'rectangle': 'rectangle',
    'diamond': 'diamond',
    'hexagon': 'hexagon',
    'round-tag': 'tag',
    'tag': 'tag',
    'octagon': 'octagon',
    'star': 'star',
    'triangle': 'triangle',
    'vee': 'vee',
    'barrel': 'barrel',
    'rhomboid': 'rhomboid',
    'polygon': 'polygon',
  };

  return shapeMap[shape] || 'ellipse';
}

/**
 * Darken a hex color for borders
 */
function darkenColor(hex: string): string {
  // Parse hex color
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) {
    return hex;
  }

  const r = Math.max(0, parseInt(result[1], 16) - 40);
  const g = Math.max(0, parseInt(result[2], 16) - 40);
  const b = Math.max(0, parseInt(result[3], 16) - 40);

  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Get default layout options for dagre
 */
export function getDagreLayoutOptions(): object {
  return {
    name: 'dagre',
    rankDir: 'TB', // Top to bottom
    nodeSep: 50,
    rankSep: 80,
    edgeSep: 10,
    animate: true,
    animationDuration: 300,
    fit: true,
    padding: 30,
  };
}

/**
 * Get grid layout options
 */
export function getGridLayoutOptions(): object {
  return {
    name: 'grid',
    fit: true,
    padding: 30,
    avoidOverlap: true,
    avoidOverlapPadding: 20,
    condense: true,
    animate: true,
    animationDuration: 300,
  };
}

/**
 * Get circle layout options
 */
export function getCircleLayoutOptions(): object {
  return {
    name: 'circle',
    fit: true,
    padding: 30,
    animate: true,
    animationDuration: 300,
    avoidOverlap: true,
  };
}

/**
 * Get concentric layout options
 * @param schema - The resolved schema to get layer ordering from
 */
export function getConcentricLayoutOptions(schema: ResolvedSchema): object {
  // Build layer order map from schema (higher order = outer ring)
  const maxOrder = Math.max(...Object.values(schema.layers).map(l => l.order), 0);
  const layerOrder: Record<string, number> = {};
  for (const [layerId, layerDef] of Object.entries(schema.layers)) {
    // Invert so higher schema order = inner ring (more central)
    layerOrder[layerId] = maxOrder - layerDef.order;
  }

  return {
    name: 'concentric',
    fit: true,
    padding: 30,
    animate: true,
    animationDuration: 300,
    avoidOverlap: true,
    concentric: (node: { data: (key: string) => string }) => {
      const layer = node.data('layer');
      return layerOrder[layer] ?? 0;
    },
    levelWidth: () => 2,
  };
}
