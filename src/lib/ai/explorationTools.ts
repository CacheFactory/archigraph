import type { AIToolUseBlock } from '../../types/electron';

// ─── Tool definitions for AI exploration ────────────────────────────────────

export const explorationTools = [
  {
    name: 'list_directory',
    description:
      'List files and directories at a given path. Returns a file tree excluding common non-source directories (node_modules, .git, dist, build, etc.).',
    input_schema: {
      type: 'object' as const,
      required: ['path'],
      properties: {
        path: {
          type: 'string',
          description: 'Absolute or relative path to list. Use "." for the root of the source folder.',
        },
        depth: {
          type: 'number',
          description: 'Max depth to recurse (default 3, max 6).',
        },
      },
    },
  },
  {
    name: 'read_file',
    description:
      'Read the contents of a single file. Large files are truncated to ~20 000 characters with a note.',
    input_schema: {
      type: 'object' as const,
      required: ['path'],
      properties: {
        path: {
          type: 'string',
          description: 'Path to the file (relative to the source folder root or absolute).',
        },
      },
    },
  },
  {
    name: 'search_code',
    description:
      'Search for a text pattern across source files using grep. Returns matching lines (capped at 200 matches). Supports basic regex.',
    input_schema: {
      type: 'object' as const,
      required: ['pattern'],
      properties: {
        pattern: {
          type: 'string',
          description: 'The search pattern (basic regex supported).',
        },
        glob: {
          type: 'string',
          description: 'File glob filter, e.g. "*.ts", "*.py", "*.go". Defaults to all files.',
        },
        path: {
          type: 'string',
          description: 'Sub-directory to search within (relative to source root). Defaults to ".".',
        },
      },
    },
  },
  {
    name: 'find_files',
    description:
      'Find files matching a name pattern (glob-style). Useful for discovering files like "*.controller.ts", "*.model.py", "Dockerfile*", "*.proto", etc. Returns file paths only (up to 200).',
    input_schema: {
      type: 'object' as const,
      required: ['pattern'],
      properties: {
        pattern: {
          type: 'string',
          description: 'Filename glob pattern, e.g. "*.controller.ts", "*.model.py", "Dockerfile*", "*.yaml", "*.proto".',
        },
        path: {
          type: 'string',
          description: 'Sub-directory to search within (relative to source root). Defaults to ".".',
        },
      },
    },
  },
];

// ─── Output tool definitions (schema + archigraph) ─────────────────────────

export const outputTools = {
  update_schema: {
    name: 'update_schema',
    description:
      'Output the complete ArchiGraph schema YAML that you have generated from analyzing the codebase. Call this tool ONCE when you are ready with the final schema.',
    input_schema: {
      type: 'object' as const,
      required: ['yaml', 'summary'],
      properties: {
        yaml: {
          type: 'string',
          description: 'The complete ArchiGraph schema YAML document.',
        },
        summary: {
          type: 'string',
          description: 'Brief summary of the schema you generated.',
        },
      },
    },
  },
  update_archigraph: {
    name: 'update_archigraph',
    description:
      'Output the complete ArchiGraph document YAML that you have generated from analyzing the codebase. Call this tool ONCE when you are ready with the final archigraph.',
    input_schema: {
      type: 'object' as const,
      required: ['yaml', 'summary'],
      properties: {
        yaml: {
          type: 'string',
          description: 'The complete ArchiGraph YAML document.',
        },
        summary: {
          type: 'string',
          description: 'Brief summary of the archigraph you generated.',
        },
      },
    },
  },
};

// ─── Tool execution ─────────────────────────────────────────────────────────

const IGNORED_DIRS = [
  'node_modules', '.git', 'dist', 'build', '.next', '.nuxt',
  '__pycache__', '.venv', 'venv', '.tox', 'target', '.gradle',
  '.idea', '.vscode', 'coverage', '.cache', '.turbo',
];

const MAX_FILE_SIZE = 20_000;
const MAX_GREP_LINES = 200;
const MAX_FIND_RESULTS = 200;

/**
 * Resolve a potentially relative path against basePath, and ensure the
 * resolved path stays within basePath (prevent path traversal).
 */
function resolvePath(basePath: string, inputPath: string): string {
  // Treat "." as basePath itself
  if (!inputPath || inputPath === '.') return basePath;

  // If already absolute, validate it's within basePath
  if (inputPath.startsWith('/')) {
    const normalized = inputPath.replace(/\/+$/, '');
    if (!normalized.startsWith(basePath)) {
      throw new Error(`Path "${inputPath}" is outside the allowed source folder.`);
    }
    return normalized;
  }

  // Relative path — join with basePath
  // Simple join; normalize .. segments
  const parts = `${basePath}/${inputPath}`.split('/');
  const resolved: string[] = [];
  for (const part of parts) {
    if (part === '..') {
      resolved.pop();
    } else if (part && part !== '.') {
      resolved.push(part);
    }
  }
  const result = '/' + resolved.join('/');
  if (!result.startsWith(basePath)) {
    throw new Error(`Path "${inputPath}" resolves outside the allowed source folder.`);
  }
  return result;
}

/**
 * Run a shell command and collect its stdout. Rejects on non-zero exit or timeout.
 */
function runShell(command: string, args: string[], cwd: string, timeoutMs = 15_000): Promise<string> {
  const api = window.electronAPI;
  if (!api) return Promise.reject(new Error('Electron API not available'));

  const shellId = `explore-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';
    let done = false;

    const timeout = setTimeout(() => {
      if (!done) {
        done = true;
        api.shell.kill(shellId);
        // Return partial output on timeout
        resolve(stdout || `(command timed out after ${timeoutMs / 1000}s)`);
      }
    }, timeoutMs);

    const unsubOut = api.shell.onStdout(shellId, (data) => {
      stdout += data;
    });
    const unsubErr = api.shell.onStderr(shellId, (data) => {
      stderr += data;
    });
    const unsubExit = api.shell.onExit(shellId, (code) => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      unsubOut();
      unsubErr();
      unsubExit();
      // grep returns exit 1 on no matches — that's fine
      if (code === 0 || code === 1) {
        resolve(stdout);
      } else {
        reject(new Error(`Command exited with code ${code}: ${stderr.slice(0, 500)}`));
      }
    });

    api.shell.execute({ command, args, cwd, id: shellId }).catch((err) => {
      if (!done) {
        done = true;
        clearTimeout(timeout);
        unsubOut();
        unsubErr();
        unsubExit();
        reject(err);
      }
    });
  });
}

/**
 * Execute an exploration tool call and return the result as a string.
 */
export async function executeExplorationTool(
  tool: AIToolUseBlock,
  basePath: string,
): Promise<string> {
  const input = tool.input as Record<string, unknown>;

  switch (tool.name) {
    case 'list_directory': {
      const targetPath = resolvePath(basePath, (input.path as string) || '.');
      const depth = Math.min(Math.max(Number(input.depth) || 3, 1), 6);

      const excludeArgs: string[] = [];
      for (const dir of IGNORED_DIRS) {
        excludeArgs.push('-not', '-path', `*/${dir}/*`);
      }

      const result = await runShell(
        'find',
        [targetPath, '-maxdepth', String(depth), ...excludeArgs],
        basePath,
      );

      // Trim to reasonable size
      const lines = result.split('\n').filter(Boolean);
      if (lines.length > 500) {
        return lines.slice(0, 500).join('\n') + `\n\n(... truncated, ${lines.length} total entries)`;
      }
      return result || '(empty directory)';
    }

    case 'read_file': {
      const filePath = resolvePath(basePath, input.path as string);
      const api = window.electronAPI;
      if (!api) throw new Error('Electron API not available');

      const content = await api.fs.readFile(filePath);
      if (content.length > MAX_FILE_SIZE) {
        return content.slice(0, MAX_FILE_SIZE) + `\n\n--- truncated (${content.length} chars total) ---`;
      }
      return content || '(empty file)';
    }

    case 'search_code': {
      const pattern = input.pattern as string;
      if (!pattern) return '(no pattern provided)';

      const searchPath = resolvePath(basePath, (input.path as string) || '.');
      const glob = input.glob as string | undefined;

      const args = ['-rn', '--color=never'];

      // Add exclude dirs
      for (const dir of IGNORED_DIRS) {
        args.push(`--exclude-dir=${dir}`);
      }

      if (glob) {
        args.push(`--include=${glob}`);
      }

      args.push(pattern, searchPath);

      const result = await runShell('grep', args, basePath, 20_000);

      const lines = result.split('\n').filter(Boolean);
      if (lines.length > MAX_GREP_LINES) {
        return lines.slice(0, MAX_GREP_LINES).join('\n') + `\n\n(... ${lines.length} total matches, showing first ${MAX_GREP_LINES})`;
      }
      return result || '(no matches found)';
    }

    case 'find_files': {
      const pattern = input.pattern as string;
      if (!pattern) return '(no pattern provided)';

      const searchPath = resolvePath(basePath, (input.path as string) || '.');

      const excludeArgs: string[] = [];
      for (const dir of IGNORED_DIRS) {
        excludeArgs.push('-not', '-path', `*/${dir}/*`);
      }

      const result = await runShell(
        'find',
        [searchPath, '-type', 'f', '-name', pattern, ...excludeArgs],
        basePath,
        20_000,
      );

      const lines = result.split('\n').filter(Boolean);
      if (lines.length > MAX_FIND_RESULTS) {
        return lines.slice(0, MAX_FIND_RESULTS).join('\n') + `\n\n(... ${lines.length} total files, showing first ${MAX_FIND_RESULTS})`;
      }
      return lines.join('\n') || '(no files found)';
    }

    default:
      return `Unknown exploration tool: ${tool.name}`;
  }
}
