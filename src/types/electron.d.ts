export interface ElectronAPI {
  getAppInfo: () => Promise<{
    version: string;
    platform: string;
    arch: string;
    electronVersion: string;
    chromeVersion: string;
    nodeVersion: string;
  }>;

  shell: {
    execute: (opts: {
      command: string;
      args: string[];
      cwd?: string;
      id: string;
    }) => Promise<{ pid: number | undefined }>;

    kill: (id: string) => Promise<boolean>;

    write: (opts: { id: string; data: string }) => Promise<boolean>;

    onStdout: (id: string, cb: (data: string) => void) => () => void;
    onStderr: (id: string, cb: (data: string) => void) => () => void;
    onExit: (id: string, cb: (code: number | null) => void) => () => void;
  };

  pty: {
    spawn: (opts: {
      command: string;
      args: string[];
      cwd?: string;
      id: string;
      cols?: number;
      rows?: number;
    }) => Promise<{ pid: number | undefined }>;

    write: (opts: { id: string; data: string }) => Promise<boolean>;

    resize: (opts: { id: string; cols: number; rows: number }) => Promise<boolean>;

    kill: (id: string) => Promise<boolean>;

    onData: (id: string, cb: (data: string) => void) => () => void;
    onExit: (id: string, cb: (code: number) => void) => () => void;
  };

  fs: {
    readFile: (filePath: string) => Promise<string>;
    writeFile: (filePath: string, content: string) => Promise<void>;
    mkdir: (dirPath: string) => Promise<void>;
    exists: (filePath: string) => Promise<boolean>;
    watch: (opts: { filePath: string; id: string }) => Promise<boolean>;
    unwatch: (id: string) => Promise<boolean>;
    onChange: (id: string, cb: (eventType: string) => void) => () => void;
  };

  dialog: {
    openDirectory: () => Promise<string | null>;
  };

  menu: {
    onNewWorkspace: (cb: () => void) => () => void;
    onOpenFolder: (cb: () => void) => () => void;
    onSettings: (cb: () => void) => () => void;
  };

  ai: {
    chat: (opts: AIChatRequest) => Promise<void>;
    cancel: (requestId: string) => Promise<boolean>;
    onStatus: (requestId: string, cb: (status: string) => void) => () => void;
    onChunk: (requestId: string, cb: (text: string) => void) => () => void;
    onToolUse: (requestId: string, cb: (tool: AIToolUseBlock) => void) => () => void;
    onDone: (requestId: string, cb: (result: AIDoneResult) => void) => () => void;
    onError: (requestId: string, cb: (error: string) => void) => () => void;
  };

  platform: string;
}

export interface AIChatRequest {
  messages: Array<{ role: 'user' | 'assistant'; content: string | Array<unknown> }>;
  systemPrompt: string;
  tools: Array<{ name: string; description: string; input_schema: Record<string, unknown> }>;
  requestId: string;
  apiKey?: string;
  model?: string;
  maxTokens?: number;
  provider?: 'anthropic' | 'google';
  thinking?: boolean;
  thinkingBudget?: number;
}

export interface AIToolUseBlock {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface AIDoneResult {
  stopReason: string;
  usage: { inputTokens: number; outputTokens: number };
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
