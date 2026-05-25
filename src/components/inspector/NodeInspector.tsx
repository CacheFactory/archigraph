import { useState } from 'react';
import { useDocumentStore, useSchemaStore } from '../../stores';
import { generateComponentPrompt } from '../../lib/prompt/generateComponentPrompt';
import { isNodeImplementable } from '../../lib/schema/implementable';
import { Dialog } from '../crud/Dialog';

const IMAGE_LINK_KEYS = new Set(['screenshot', 'image', 'mockup', 'thumbnail', 'preview']);
const IMAGE_KEY_PATTERNS = /(?:url|mockup|wireframe|screenshot|image)/i;
const IMAGE_EXTENSIONS = /\.(png|jpg|jpeg|gif|svg|webp|bmp|ico)(\?.*)?$/i;

function isImageLink(key: string, value: string): boolean {
  return IMAGE_LINK_KEYS.has(key.toLowerCase()) || IMAGE_KEY_PATTERNS.test(key) || IMAGE_EXTENSIONS.test(value);
}

interface NodeInspectorProps {
  nodeId: string;
  onEdit?: () => void;
  onDelete?: () => void;
  onDrillDown?: (nodeId: string) => void;
  subGraphNodeCount?: number | null;
}

export function NodeInspector({ nodeId, onEdit, onDelete, onDrillDown, subGraphNodeCount }: NodeInspectorProps) {
  const node = useDocumentStore((state) => state.getNode(nodeId));
  const document = useDocumentStore((state) => state.document);
  const schema = useSchemaStore((state) => state.schema);
  const [promptCopied, setPromptCopied] = useState(false);
  const [showPromptModal, setShowPromptModal] = useState(false);
  const [promptContent, setPromptContent] = useState('');

  if (!node) {
    return (
      <div className="p-4 text-gray-400">
        Node not found: {nodeId}
      </div>
    );
  }

  const kindDef = schema.nodeKinds[node.kind];
  const layerDef = schema.layers[node.layer];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-100">
            {node.name || node.id}
          </h2>
          <div className="flex items-center gap-2 mt-1">
            <span
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: kindDef?.ui.color || '#666' }}
            />
            <span className="text-sm text-gray-400">
              {kindDef?.label || node.kind}
            </span>
            <span className="text-gray-600">|</span>
            <span className="text-sm text-gray-400">
              {layerDef?.label || node.layer}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          {onEdit && (
            <button
              onClick={onEdit}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Edit
            </button>
          )}
          {onDelete && (
            <button
              onClick={onDelete}
              className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Drill-down button for recursive nodes */}
      {kindDef?.recursive && onDrillDown && (
        <div>
          <button
            onClick={() => onDrillDown(nodeId)}
            className="w-full px-3 py-2 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors"
          >
            {subGraphNodeCount != null
              ? `Open Sub-Graph (${subGraphNodeCount} nodes)`
              : 'Create Sub-Graph'}
          </button>
        </div>
      )}

      {/* Generate Prompt button for nodes that support it (configured in schema) */}
      {kindDef?.ui.supportsPromptGeneration && document && (
        <div>
          <button
            onClick={() => {
              const prompt = generateComponentPrompt(node, document, schema);
              setPromptContent(prompt);
              setShowPromptModal(true);
              setPromptCopied(false);
            }}
            className="w-full px-3 py-2 text-sm bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
          >
            Generate API Prompt
          </button>
        </div>
      )}

      {/* Implementable toggle */}
      <div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={isNodeImplementable(node, schema)}
            onChange={(e) => {
              const schemaDefault = schema.nodeKinds[node.kind]?.implementable ?? false;
              const newValue = e.target.checked;
              // Only store override if it differs from the schema default
              if (newValue === schemaDefault) {
                useDocumentStore.getState().updateNode(nodeId, { implementable: undefined });
              } else {
                useDocumentStore.getState().updateNode(nodeId, { implementable: newValue });
              }
            }}
            className="rounded border-gray-600 text-blue-500 focus:ring-blue-500 bg-gray-700"
          />
          <span className="text-sm text-gray-300">Implementable</span>
        </label>
      </div>

      {/* Prompt modal */}
      {showPromptModal && (
        <Dialog
          title="Implementation Prompt"
          onClose={() => setShowPromptModal(false)}
          maxWidth="lg"
          footer={
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(promptContent).then(() => {
                    setPromptCopied(true);
                    setTimeout(() => setPromptCopied(false), 2000);
                  });
                }}
                className="px-4 py-2 text-sm bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
              >
                {promptCopied ? 'Copied!' : 'Copy to Clipboard'}
              </button>
              <button
                onClick={() => setShowPromptModal(false)}
                className="px-4 py-2 text-sm bg-gray-700 text-gray-200 rounded hover:bg-gray-600 transition-colors"
              >
                Close
              </button>
            </div>
          }
        >
          <pre className="text-sm text-gray-200 whitespace-pre-wrap break-words font-mono bg-gray-800 p-4 rounded overflow-auto max-h-[60vh]">
            {promptContent}
          </pre>
        </Dialog>
      )}

      {/* Core properties */}
      <div className="space-y-3">
        <PropertySection title="Identity">
          <PropertyRow label="ID" value={node.id} />
          <PropertyRow label="Kind" value={node.kind} />
          <PropertyRow label="Layer" value={node.layer} />
          {node.type && <PropertyRow label="Type" value={node.type} />}
        </PropertySection>

        {/* Tags */}
        {node.tags && node.tags.length > 0 && (
          <PropertySection title="Tags">
            <div className="flex flex-wrap gap-1">
              {node.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 text-xs bg-gray-700 text-gray-300 rounded"
                >
                  {tag}
                </span>
              ))}
            </div>
          </PropertySection>
        )}

        {/* Locator */}
        {node.locator && (
          <PropertySection title="Locator">
            {node.locator.uri && <PropertyRow label="URI" value={node.locator.uri} />}
            {node.locator.path && <PropertyRow label="Path" value={node.locator.path} />}
            {node.locator.symbol && <PropertyRow label="Symbol" value={node.locator.symbol} />}
            {node.locator.line_start && (
              <PropertyRow
                label="Lines"
                value={`${node.locator.line_start}${node.locator.line_end ? `-${node.locator.line_end}` : ''}`}
              />
            )}
          </PropertySection>
        )}

        {/* Links */}
        {node.links && Object.keys(node.links).length > 0 && (
          <PropertySection title="Links">
            {Object.entries(node.links).map(([key, value]) =>
              isImageLink(key, value) ? (
                <ImageLink key={key} label={key} url={value} />
              ) : (
                <PropertyRow
                  key={key}
                  label={key}
                  value={
                    <a
                      href={value}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:underline break-all"
                    >
                      {value}
                    </a>
                  }
                />
              )
            )}
          </PropertySection>
        )}

        {/* Extension fields (x.*) */}
        {node.x && Object.keys(node.x).length > 0 && (
          <PropertySection title="Custom Fields">
            <ExtensionFields data={node.x} prefix="x" />
          </PropertySection>
        )}

        {/* Other properties */}
        {node.properties && Object.keys(node.properties).length > 0 && (
          <PropertySection title="Properties">
            {Object.entries(node.properties).map(([key, value]) => (
              <PropertyRow
                key={key}
                label={key}
                value={typeof value === 'object' ? JSON.stringify(value) : String(value)}
              />
            ))}
          </PropertySection>
        )}
      </div>
    </div>
  );
}

function PropertySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-medium text-gray-400 mb-2">{title}</h3>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function PropertyRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <span className="text-gray-500 min-w-[80px]">{label}:</span>
      <span className="text-gray-200 break-all">{value}</span>
    </div>
  );
}

function ImageLink({ label, url }: { label: string; url: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <PropertyRow
        label={label}
        value={
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:underline break-all"
          >
            {url}
          </a>
        }
      />
    );
  }

  return (
    <div className="space-y-1">
      <span className="text-sm text-gray-500">{label}:</span>
      <a href={url} target="_blank" rel="noopener noreferrer" className="block">
        <img
          src={url}
          alt={label}
          className="rounded border border-gray-700 max-w-full cursor-pointer hover:border-blue-400 transition-colors"
          style={{ maxHeight: 200 }}
          onError={() => setFailed(true)}
        />
      </a>
    </div>
  );
}

function ExtensionFields({ data, prefix }: { data: Record<string, unknown>; prefix: string }) {
  return (
    <div className="space-y-1">
      {Object.entries(data).map(([key, value]) => {
        const fullKey = `${prefix}.${key}`;
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          return (
            <div key={key} className="ml-2">
              <span className="text-sm text-gray-400">{key}:</span>
              <ExtensionFields data={value as Record<string, unknown>} prefix={fullKey} />
            </div>
          );
        }
        const strValue = Array.isArray(value) ? value.join(', ') : String(value);
        if (typeof value === 'string' && isImageLink(key, value)) {
          return <ImageLink key={key} label={key} url={value} />;
        }
        return (
          <PropertyRow
            key={key}
            label={key}
            value={strValue}
          />
        );
      })}
    </div>
  );
}
