import { useState, useRef, useCallback, useEffect } from 'react';
import { Dialog } from '../crud/Dialog';
import { useSettingsStore } from '../../stores';
import { useProjectStore } from '../../stores/projectStore';
import { useDocumentStore } from '../../stores/documentStore';
import { useSchemaStore } from '../../stores/schemaStore';
import { useSelectionStore } from '../../stores/selectionStore';
import { explorationTools, outputTools } from '../../lib/ai/explorationTools';
import { startAgentLoop } from '../../lib/ai/agentLoop';
import type { AgentLoopResult } from '../../lib/ai/agentLoop';
import { generateSchemaPrompt, generateArchigraphPrompt } from '../../lib/prompt/generateReversePrompt';
import { generateWorkspaceAgentsMd } from '../../lib/workspace/claudeMd';
import { Loader2, CheckCircle, AlertCircle, Clock, ChevronDown, ChevronUp } from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────────────

type PhaseStatus = 'idle' | 'exploring' | 'done' | 'error';

interface ActivityEntry {
  tool: string;
  detail: string;
  timestamp: number;
}

interface ImportFromCodeDialogProps {
  /** The source code directory to analyze */
  dir: string;
  onClose: () => void;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function ImportFromCodeDialog({ dir, onClose }: ImportFromCodeDialogProps) {
  // Phase 1: Schema
  const [schemaStatus, setSchemaStatus] = useState<PhaseStatus>('idle');
  const [schemaText, setSchemaText] = useState('');
  const [schemaActivity, setSchemaActivity] = useState<ActivityEntry[]>([]);
  const [schemaError, setSchemaError] = useState('');
  const [schemaYaml, setSchemaYaml] = useState<string | null>(null);
  const [schemaTurn, setSchemaTurn] = useState(0);
  const [schemaLogOpen, setSchemaLogOpen] = useState(true);

  // Phase 2: Archigraph
  const [archigraphStatus, setArchigraphStatus] = useState<PhaseStatus>('idle');
  const [archigraphText, setArchigraphText] = useState('');
  const [archigraphActivity, setArchigraphActivity] = useState<ActivityEntry[]>([]);
  const [archigraphError, setArchigraphError] = useState('');
  const [archigraphYaml, setArchigraphYaml] = useState<string | null>(null);
  const [archigraphTurn, setArchigraphTurn] = useState(0);
  const [archigraphLogOpen, setArchigraphLogOpen] = useState(true);

  // Project creation
  const [saving, setSaving] = useState(false);

  // Cancel handles
  const schemaCancelRef = useRef<(() => void) | null>(null);
  const archigraphCancelRef = useRef<(() => void) | null>(null);

  // ── Phase 1: Generate Schema ───────────────────────────────────────────

  const handleGenerateSchema = useCallback(() => {
    setSchemaStatus('exploring');
    setSchemaText('');
    setSchemaActivity([]);
    setSchemaError('');
    setSchemaYaml(null);
    setSchemaTurn(0);
    // Reset phase 2 when re-generating schema
    setArchigraphStatus('idle');
    setArchigraphText('');
    setArchigraphActivity([]);
    setArchigraphError('');
    setArchigraphYaml(null);

    const provider = (useSettingsStore.getState().getSetting('aiProvider') as string) || 'anthropic';
    const apiKey = provider === 'google'
      ? (useSettingsStore.getState().getSetting('googleApiKey') as string) || undefined
      : (useSettingsStore.getState().getSetting('anthropicApiKey') as string) || undefined;
    const systemPrompt = generateSchemaPrompt(dir);

    const tools = [
      ...explorationTools,
      outputTools.update_schema,
    ];

    const { cancel } = startAgentLoop(
      {
        systemPrompt,
        userMessage: `Please thoroughly explore the codebase at "${dir}" and generate an ArchiGraph schema. Start by listing the root directory (depth 4+), then use find_files to discover all key file types (configs, routes, models, controllers, services). Read at least 15-20 files before generating the schema.`,
        tools,
        outputToolNames: ['update_schema'],
        basePath: dir,
        maxTurns: 35,
        apiKey,
        maxTokens: 32768,
        provider: provider as 'anthropic' | 'google',
      },
      {
        onTurnStart: (turn) => setSchemaTurn(turn),
        onChunk: (text) => setSchemaText((prev) => prev + text),
        onToolCall: (name, input) => {
          const detail = summarizeToolCall(name, input);
          setSchemaActivity((prev) => [...prev, { tool: name, detail, timestamp: Date.now() }]);
        },
        onToolResult: (name, preview) => {
          setSchemaActivity((prev) => [...prev, { tool: `${name} result`, detail: preview, timestamp: Date.now() }]);
        },
        onComplete: async (result: AgentLoopResult) => {
          if (result.yaml) {
            setSchemaYaml(result.yaml);
            setSchemaStatus('done');
            // Write schema to disk immediately so it's visible
            const api = window.electronAPI;
            if (api) {
              await api.fs.writeFile(`${dir}/schema.yaml`, result.yaml);
            }
          } else {
            setSchemaError('AI finished without generating a schema');
            setSchemaStatus('error');
          }
        },
        onError: (error) => {
          setSchemaError(error);
          setSchemaStatus('error');
        },
      },
    );

    schemaCancelRef.current = cancel;
  }, [dir]);

  const handleCancelSchema = useCallback(() => {
    schemaCancelRef.current?.();
    setSchemaStatus('idle');
  }, []);

  // ── Phase 2: Generate Archigraph ──────────────────────────────────────

  const handleGenerateArchigraph = useCallback(() => {
    if (!schemaYaml) return;

    setArchigraphStatus('exploring');
    setArchigraphText('');
    setArchigraphActivity([]);
    setArchigraphError('');
    setArchigraphYaml(null);
    setArchigraphTurn(0);

    const provider = (useSettingsStore.getState().getSetting('aiProvider') as string) || 'anthropic';
    const apiKey = provider === 'google'
      ? (useSettingsStore.getState().getSetting('googleApiKey') as string) || undefined
      : (useSettingsStore.getState().getSetting('anthropicApiKey') as string) || undefined;
    const systemPrompt = generateArchigraphPrompt(dir, schemaYaml);

    const tools = [
      ...explorationTools,
      outputTools.update_archigraph,
    ];

    const { cancel } = startAgentLoop(
      {
        systemPrompt,
        userMessage: `Please thoroughly explore the codebase at "${dir}" and generate a comprehensive ArchiGraph document. Start by listing all directories (depth 4+), use find_files to discover routes, models, services, and configs. Read every significant source file. Every feature, endpoint, service, store, and data connection must be captured as nodes and edges. Do not stop until you have mapped the entire system.`,
        tools,
        outputToolNames: ['update_archigraph'],
        basePath: dir,
        maxTurns: 40,
        apiKey,
        maxTokens: 32768,
        provider: provider as 'anthropic' | 'google',
      },
      {
        onTurnStart: (turn) => setArchigraphTurn(turn),
        onChunk: (text) => setArchigraphText((prev) => prev + text),
        onToolCall: (name, input) => {
          const detail = summarizeToolCall(name, input);
          setArchigraphActivity((prev) => [...prev, { tool: name, detail, timestamp: Date.now() }]);
        },
        onToolResult: (name, preview) => {
          setArchigraphActivity((prev) => [...prev, { tool: `${name} result`, detail: preview, timestamp: Date.now() }]);
        },
        onComplete: async (result: AgentLoopResult) => {
          if (result.yaml) {
            setArchigraphYaml(result.yaml);
            setArchigraphStatus('done');
            // Write archigraph to disk immediately so it's visible
            const api = window.electronAPI;
            if (api) {
              await api.fs.writeFile(`${dir}/archigraph.yaml`, result.yaml);
            }
          } else {
            setArchigraphError('AI finished without generating an archigraph');
            setArchigraphStatus('error');
          }
        },
        onError: (error) => {
          setArchigraphError(error);
          setArchigraphStatus('error');
        },
      },
    );

    archigraphCancelRef.current = cancel;
  }, [dir, schemaYaml]);

  const handleCancelArchigraph = useCallback(() => {
    archigraphCancelRef.current?.();
    setArchigraphStatus('idle');
  }, []);

  // ── On mount: check for existing schema.yaml, otherwise auto-generate ──

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const api = window.electronAPI;
    if (!api) {
      handleGenerateSchema();
      return;
    }

    (async () => {
      const schemaPath = `${dir}/schema.yaml`;
      if (await api.fs.exists(schemaPath)) {
        const existing = await api.fs.readFile(schemaPath);
        if (existing && existing.trim().length > 0) {
          setSchemaYaml(existing);
          setSchemaStatus('done');
          return;
        }
      }
      handleGenerateSchema();
    })();
  }, [dir, handleGenerateSchema]);

  // ── Open Project: write files and load ─────────────────────────────────

  const handleOpenProject = useCallback(async () => {
    if (!schemaYaml || !archigraphYaml) return;

    const api = window.electronAPI;
    if (!api) return;

    setSaving(true);

    try {
      // Write schema, archigraph, and workspace AGENTS.md
      await api.fs.writeFile(`${dir}/schema.yaml`, schemaYaml);
      await api.fs.writeFile(`${dir}/archigraph.yaml`, archigraphYaml);
      await api.fs.writeFile(`${dir}/AGENTS.md`, generateWorkspaceAgentsMd());

      // Reset stores and open the project
      useDocumentStore.getState().reset();
      useSchemaStore.getState().loadDefaultSchema();
      useSelectionStore.getState().clearSelection();
      await useProjectStore.getState().openProject(dir);

      onClose();
    } catch (err) {
      console.error('Failed to write project files:', err);
      setSaving(false);
    }
  }, [dir, schemaYaml, archigraphYaml, onClose]);

  // ── Render ────────────────────────────────────────────────────────────

  const bothDone = schemaStatus === 'done' && archigraphStatus === 'done' && schemaYaml && archigraphYaml;

  const footer = (
    <div className="flex items-center justify-between">
      <div className="text-xs text-gray-500 truncate max-w-xs" title={dir}>{dir}</div>
      <div className="flex gap-2">
        <button
          onClick={onClose}
          className="px-3 py-1.5 text-sm text-gray-300 hover:text-white bg-gray-800 hover:bg-gray-700 rounded transition-colors"
        >
          Cancel
        </button>
        {bothDone && (
          <button
            onClick={handleOpenProject}
            disabled={saving}
            className="px-3 py-1.5 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors disabled:opacity-50"
          >
            {saving ? 'Opening...' : 'Open Project'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Dialog title="Import from Code" onClose={onClose} footer={footer} maxWidth="3xl">
      <div className="space-y-4">
        {/* ── Phase 1: Schema ────────────────────────────────────────── */}
        <PhaseCard
          title="Generate Schema"
          description="Analyzing codebase to create layers, kinds, and fields"
          status={schemaStatus}
          turn={schemaTurn}
          maxTurns={35}
          activity={schemaActivity}
          streamText={schemaText}
          error={schemaError}
          logOpen={schemaLogOpen}
          onToggleLog={() => setSchemaLogOpen((v) => !v)}
          disabled={false}
          onStart={handleGenerateSchema}
          onCancel={handleCancelSchema}
          resultLabel={schemaYaml ? `Schema loaded (${schemaYaml.split('\n').length} lines)` : undefined}
        />

        {/* ── Phase 2: Archigraph ───────────────────────────────────── */}
        <PhaseCard
          title="Generate Archigraph"
          description="Mapping components, services, interfaces, and relationships"
          status={archigraphStatus}
          turn={archigraphTurn}
          maxTurns={40}
          activity={archigraphActivity}
          streamText={archigraphText}
          error={archigraphError}
          logOpen={archigraphLogOpen}
          onToggleLog={() => setArchigraphLogOpen((v) => !v)}
          disabled={schemaStatus !== 'done' || !schemaYaml}
          onStart={handleGenerateArchigraph}
          onCancel={handleCancelArchigraph}
          resultLabel={archigraphYaml ? `Archigraph generated (${archigraphYaml.split('\n').length} lines)` : undefined}
        />
      </div>
    </Dialog>
  );
}

// ─── Phase Card Sub-component ───────────────────────────────────────────────

interface PhaseCardProps {
  title: string;
  description: string;
  status: PhaseStatus;
  turn: number;
  maxTurns: number;
  activity: ActivityEntry[];
  streamText: string;
  error: string;
  logOpen: boolean;
  onToggleLog: () => void;
  disabled: boolean;
  onStart: () => void;
  onCancel: () => void;
  resultLabel?: string;
}

function PhaseCard({
  title,
  description,
  status,
  turn,
  maxTurns,
  activity,
  streamText,
  error,
  logOpen,
  onToggleLog,
  disabled,
  onStart,
  onCancel,
  resultLabel,
}: PhaseCardProps) {
  const borderColor =
    status === 'exploring'
      ? 'border-blue-600'
      : status === 'done'
        ? 'border-green-800'
        : status === 'error'
          ? 'border-red-800'
          : 'border-gray-800';

  const bgColor =
    status === 'exploring'
      ? 'bg-blue-950/20'
      : status === 'done'
        ? 'bg-green-950/10'
        : status === 'error'
          ? 'bg-red-950/10'
          : 'bg-gray-900/50';

  const progressPct = maxTurns > 0 ? Math.min((turn / maxTurns) * 100, 100) : 0;

  return (
    <div className={`rounded-lg border p-4 ${borderColor} ${bgColor}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <PhaseStatusIcon status={status} />
          <div>
            <h3 className="text-sm font-semibold text-gray-200">{title}</h3>
            <p className="text-xs text-gray-500">{description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {status === 'exploring' ? (
            <button
              onClick={onCancel}
              className="px-3 py-1.5 text-xs text-red-400 hover:text-red-300 bg-red-950/30 hover:bg-red-950/50 rounded transition-colors"
            >
              Cancel
            </button>
          ) : (
            <button
              onClick={onStart}
              disabled={disabled || status === 'exploring'}
              className="px-3 py-1.5 text-xs text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {status === 'done' || status === 'error' ? 'Re-generate' : 'Generate'}
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {(status === 'exploring' || status === 'done') && turn > 0 && (
        <div className="mb-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-400">
              {status === 'done' ? `Completed in ${turn} turns` : `Turn ${turn} / ${maxTurns}`}
            </span>
            {status === 'exploring' && (
              <span className="text-xs text-gray-500">{Math.round(progressPct)}%</span>
            )}
          </div>
          <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                status === 'done' ? 'bg-green-500' : 'bg-blue-500'
              }`}
              style={{ width: `${status === 'done' ? 100 : progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Result label */}
      {resultLabel && status === 'done' && (
        <div className="text-xs text-green-400 mb-2">{resultLabel}</div>
      )}

      {/* Activity log */}
      {activity.length > 0 && (
        <div className="mt-2">
          <button
            onClick={onToggleLog}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-300 transition-colors mb-1"
          >
            {logOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            Activity ({activity.length})
          </button>
          {logOpen && (
            <div className="max-h-40 overflow-y-auto space-y-0.5">
              {activity.map((entry, i) => (
                <div key={i} className="text-xs font-mono text-gray-500 flex gap-2">
                  <span className="text-gray-600 shrink-0 w-24 truncate">{entry.tool}</span>
                  <span className="truncate">{entry.detail}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Streaming text preview */}
      {status === 'exploring' && streamText && (
        <div className="mt-2 max-h-32 overflow-y-auto">
          <pre className="text-xs text-gray-400 whitespace-pre-wrap font-mono leading-relaxed">
            {streamText.slice(-600)}
          </pre>
        </div>
      )}

      {/* Error */}
      {status === 'error' && error && (
        <div className="mt-2 text-xs text-red-400">{error}</div>
      )}
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function PhaseStatusIcon({ status }: { status: PhaseStatus }) {
  switch (status) {
    case 'idle':
      return <Clock className="w-4 h-4 text-gray-500 shrink-0" />;
    case 'exploring':
      return <Loader2 className="w-4 h-4 text-blue-400 animate-spin shrink-0" />;
    case 'done':
      return <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />;
    case 'error':
      return <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />;
  }
}

function summarizeToolCall(name: string, input: Record<string, unknown>): string {
  switch (name) {
    case 'list_directory':
      return `ls ${input.path || '.'}${input.depth ? ` (depth ${input.depth})` : ''}`;
    case 'read_file':
      return String(input.path || '');
    case 'search_code':
      return `"${input.pattern}"${input.glob ? ` in ${input.glob}` : ''}${input.path ? ` under ${input.path}` : ''}`;
    case 'find_files':
      return `${input.pattern}${input.path ? ` in ${input.path}` : ''}`;
    default:
      return JSON.stringify(input).slice(0, 100);
  }
}
