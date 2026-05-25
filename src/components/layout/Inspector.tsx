import { useState } from 'react';
import { X, Maximize2, Minimize2 } from 'lucide-react';
import { useSelectionStore, useDocumentStore } from '../../stores';
import { NodeInspector } from '../inspector/NodeInspector';
import { EdgeInspector } from '../inspector/EdgeInspector';

interface InspectorProps {
  onEditNode?: (nodeId: string) => void;
  onDeleteNode?: (nodeId: string) => void;
  onEditEdge?: (edgeIndex: number) => void;
  onDeleteEdge?: (edgeIndex: number) => void;
  onDrillDown?: (nodeId: string) => void;
  subGraphNodeCount?: number | null;
}

export function Inspector({
  onEditNode,
  onDeleteNode,
  onEditEdge,
  onDeleteEdge,
  onDrillDown,
  subGraphNodeCount,
}: InspectorProps) {
  const [expanded, setExpanded] = useState(false);
  const selectedType = useSelectionStore((state) => state.selectedType);
  const selectedNodeId = useSelectionStore((state) => state.selectedNodeId);
  const selectedNodeIds = useSelectionStore((state) => state.selectedNodeIds);
  const selectedEdgeIndex = useSelectionStore((state) => state.selectedEdgeIndex);
  const clearSelection = useSelectionStore((state) => state.clearSelection);
  const document = useDocumentStore((state) => state.document);

  if (!selectedType || !document) {
    return (
      <div className="w-80 bg-gray-900 border-l border-gray-800 p-4">
        <div className="text-gray-400 text-sm">
          <p>Select a node or edge to view details.</p>
          <p className="mt-1 text-xs text-gray-500">Hold Shift to select multiple nodes.</p>
        </div>
      </div>
    );
  }

  const multiSelected = selectedNodeIds.length > 1;

  const content = (
    <>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800 shrink-0">
        <h2 className="text-sm font-medium text-gray-300">
          {selectedType === 'edge'
            ? 'Edge Details'
            : multiSelected
              ? `${selectedNodeIds.length} Nodes Selected`
              : 'Node Details'}
        </h2>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded"
            title={expanded ? 'Collapse panel' : 'Expand panel'}
          >
            {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={clearSelection}
            className="p-1 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {selectedType === 'node' && multiSelected && (
          <div className="space-y-2">
            {selectedNodeIds.map((nodeId) => {
              const node = document.nodes.find((n) => n.id === nodeId);
              if (!node) return null;
              return (
                <div
                  key={nodeId}
                  className={`px-3 py-2 rounded border cursor-pointer transition-colors ${
                    nodeId === selectedNodeId
                      ? 'border-blue-500 bg-blue-950/30'
                      : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                  }`}
                  onClick={() => useSelectionStore.getState().selectNode(nodeId)}
                >
                  <div className="text-sm text-gray-200 font-medium">{node.name || node.id}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {node.kind} &middot; {node.layer}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {selectedType === 'node' && !multiSelected && selectedNodeId && (
          <NodeInspector
            nodeId={selectedNodeId}
            onEdit={onEditNode ? () => onEditNode(selectedNodeId) : undefined}
            onDelete={onDeleteNode ? () => onDeleteNode(selectedNodeId) : undefined}
            onDrillDown={onDrillDown}
            subGraphNodeCount={subGraphNodeCount}
          />
        )}
        {selectedType === 'edge' && selectedEdgeIndex !== null && (
          <EdgeInspector
            edgeIndex={selectedEdgeIndex}
            onEdit={onEditEdge ? () => onEditEdge(selectedEdgeIndex) : undefined}
            onDelete={onDeleteEdge ? () => onDeleteEdge(selectedEdgeIndex) : undefined}
          />
        )}
      </div>
    </>
  );

  if (expanded) {
    return (
      <>
        {/* Placeholder keeps w-80 in the flex flow so graph doesn't shift */}
        <div className="w-80 shrink-0 bg-gray-900 border-l border-gray-800" />
        {/* Expanded overlay positioned over the graph canvas */}
        <div className="absolute top-0 right-0 bottom-0 w-[50%] min-w-[480px] max-w-[800px] z-10 bg-gray-900 border-l border-gray-800 flex flex-col shadow-2xl">
          {content}
        </div>
      </>
    );
  }

  return (
    <div className="w-80 shrink-0 bg-gray-900 border-l border-gray-800 flex flex-col">
      {content}
    </div>
  );
}
