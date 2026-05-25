import { contextBridge, ipcRenderer } from 'electron';

const platform = process.platform;

contextBridge.exposeInMainWorld('electronAPI', {
  getAppInfo: () => ipcRenderer.invoke('app:getInfo'),

  shell: {
    execute: (opts: { command: string; args: string[]; cwd?: string; id: string }) =>
      ipcRenderer.invoke('shell:execute', opts),

    kill: (id: string) => ipcRenderer.invoke('shell:kill', id),

    write: (opts: { id: string; data: string }) =>
      ipcRenderer.invoke('shell:write', opts),

    onStdout: (id: string, cb: (data: string) => void) => {
      const channel = `shell:stdout:${id}`;
      const listener = (_event: Electron.IpcRendererEvent, data: string) => cb(data);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },

    onStderr: (id: string, cb: (data: string) => void) => {
      const channel = `shell:stderr:${id}`;
      const listener = (_event: Electron.IpcRendererEvent, data: string) => cb(data);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },

    onExit: (id: string, cb: (code: number | null) => void) => {
      const channel = `shell:exit:${id}`;
      const listener = (_event: Electron.IpcRendererEvent, code: number | null) => cb(code);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },
  },

  pty: {
    spawn: (opts: { command: string; args: string[]; cwd?: string; id: string; cols?: number; rows?: number }) =>
      ipcRenderer.invoke('pty:spawn', opts),

    write: (opts: { id: string; data: string }) =>
      ipcRenderer.invoke('pty:write', opts),

    resize: (opts: { id: string; cols: number; rows: number }) =>
      ipcRenderer.invoke('pty:resize', opts),

    kill: (id: string) => ipcRenderer.invoke('pty:kill', id),

    onData: (id: string, cb: (data: string) => void) => {
      const channel = `pty:data:${id}`;
      const listener = (_event: Electron.IpcRendererEvent, data: string) => cb(data);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },

    onExit: (id: string, cb: (code: number) => void) => {
      const channel = `pty:exit:${id}`;
      const listener = (_event: Electron.IpcRendererEvent, code: number) => cb(code);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },
  },

  fs: {
    readFile: (filePath: string) => ipcRenderer.invoke('fs:readFile', filePath),
    writeFile: (filePath: string, content: string) => ipcRenderer.invoke('fs:writeFile', filePath, content),
    mkdir: (dirPath: string) => ipcRenderer.invoke('fs:mkdir', dirPath),
    exists: (filePath: string) => ipcRenderer.invoke('fs:exists', filePath),

    watch: (opts: { filePath: string; id: string }) => ipcRenderer.invoke('fs:watch', opts),
    unwatch: (id: string) => ipcRenderer.invoke('fs:unwatch', id),
    onChange: (id: string, cb: (eventType: string) => void) => {
      const channel = `fs:change:${id}`;
      const listener = (_event: Electron.IpcRendererEvent, eventType: string) => cb(eventType);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },
  },

  dialog: {
    openDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),
  },

  menu: {
    onNewWorkspace: (cb: () => void) => {
      const listener = () => cb();
      ipcRenderer.on('menu:new-workspace', listener);
      return () => ipcRenderer.removeListener('menu:new-workspace', listener);
    },
    onOpenFolder: (cb: () => void) => {
      const listener = () => cb();
      ipcRenderer.on('menu:open-folder', listener);
      return () => ipcRenderer.removeListener('menu:open-folder', listener);
    },
    onSettings: (cb: () => void) => {
      const listener = () => cb();
      ipcRenderer.on('menu:settings', listener);
      return () => ipcRenderer.removeListener('menu:settings', listener);
    },
  },

  ai: {
    chat: (opts: {
      messages: Array<{ role: string; content: string | Array<unknown> }>;
      systemPrompt: string;
      tools: Array<{ name: string; description: string; input_schema: Record<string, unknown> }>;
      requestId: string;
      apiKey?: string;
      model?: string;
      maxTokens?: number;
      provider?: 'anthropic' | 'google';
      thinking?: boolean;
      thinkingBudget?: number;
    }) => ipcRenderer.invoke('ai:chat', opts),

    cancel: (requestId: string) => ipcRenderer.invoke('ai:cancel', requestId),

    onStatus: (requestId: string, cb: (status: string) => void) => {
      const channel = `ai:status:${requestId}`;
      const listener = (_event: Electron.IpcRendererEvent, status: string) => cb(status);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },

    onChunk: (requestId: string, cb: (text: string) => void) => {
      const channel = `ai:chunk:${requestId}`;
      const listener = (_event: Electron.IpcRendererEvent, text: string) => cb(text);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },

    onToolUse: (
      requestId: string,
      cb: (tool: { id: string; name: string; input: Record<string, unknown> }) => void,
    ) => {
      const channel = `ai:tool_use:${requestId}`;
      const listener = (
        _event: Electron.IpcRendererEvent,
        tool: { id: string; name: string; input: Record<string, unknown> },
      ) => cb(tool);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },

    onDone: (
      requestId: string,
      cb: (result: { stopReason: string; usage: { inputTokens: number; outputTokens: number } }) => void,
    ) => {
      const channel = `ai:done:${requestId}`;
      const listener = (
        _event: Electron.IpcRendererEvent,
        result: { stopReason: string; usage: { inputTokens: number; outputTokens: number } },
      ) => cb(result);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },

    onError: (requestId: string, cb: (error: string) => void) => {
      const channel = `ai:error:${requestId}`;
      const listener = (_event: Electron.IpcRendererEvent, error: string) => cb(error);
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },
  },

  platform,
});
