import type { z } from 'zod';
import type { Workspace } from './workspace.js';

type ZodRawShape = Record<string, z.ZodTypeAny>;

export interface Tool {
  name: string;
  description: string;
  inputSchema: ZodRawShape;
  handler: (workspace: Workspace, input: any) => Promise<ToolResult>;
}

export interface ToolResult {
  [x: string]: unknown;
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}
