export interface SettingOptionDef {
  value: string;
  label: string;
  /** Which AI provider this option belongs to (for filtering model options) */
  provider?: string;
}

export interface SettingDef {
  name: string;
  label: string;
  type: 'string' | 'text' | 'boolean' | 'number' | 'password' | 'select';
  description: string;
  defaultValue: string | boolean | number;
  validation: string; // regex pattern, empty = no validation
  options?: SettingOptionDef[]; // for select type
  /** Only show this setting when another setting has a specific value */
  visibleWhen?: { setting: string; value: string };
}

export const settingsRegistry: SettingDef[] = [
  {
    name: 'aiProvider',
    label: 'AI Provider',
    type: 'select',
    description: 'Which AI provider to use for all AI features.',
    defaultValue: 'anthropic',
    validation: '',
    options: [
      { value: 'anthropic', label: 'Anthropic (Claude)' },
      { value: 'google', label: 'Google (Gemini)' },
    ],
  },
  {
    name: 'anthropicApiKey',
    label: 'Anthropic API Key',
    type: 'password',
    description: 'API key for Claude AI. Falls back to ANTHROPIC_API_KEY environment variable.',
    defaultValue: '',
    validation: '',
    visibleWhen: { setting: 'aiProvider', value: 'anthropic' },
  },
  {
    name: 'googleApiKey',
    label: 'Google API Key',
    type: 'password',
    description: 'API key for Gemini AI. Falls back to GOOGLE_API_KEY environment variable.',
    defaultValue: '',
    validation: '',
    visibleWhen: { setting: 'aiProvider', value: 'google' },
  },
  {
    name: 'aiModel',
    label: 'AI Model',
    type: 'select',
    description: 'Model to use for the architecture chat.',
    defaultValue: 'claude-sonnet-4-5-20250929',
    validation: '',
    options: [
      { value: 'claude-sonnet-4-5-20250929', label: 'Claude Sonnet 4.5', provider: 'anthropic' },
      { value: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6', provider: 'anthropic' },
      { value: 'claude-opus-4-6', label: 'Claude Opus 4.6', provider: 'anthropic' },
      { value: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5', provider: 'anthropic' },
      { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', provider: 'google' },
      { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', provider: 'google' },
      { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash', provider: 'google' },
    ],
  },
  {
    name: 'aiThinking',
    label: 'Extended Thinking',
    type: 'boolean',
    description: 'Enable extended thinking (reasoning) mode. The model will spend extra tokens thinking through the problem before responding. Improves quality for complex architectures but increases cost and latency.',
    defaultValue: false,
    validation: '',
  },
  {
    name: 'aiThinkingBudget',
    label: 'Thinking Budget (tokens)',
    type: 'number',
    description: 'Maximum tokens the model can use for thinking. Higher values allow deeper reasoning. Anthropic range: 1024-32768. Gemini: 0-24576.',
    defaultValue: 10000,
    validation: '',
    visibleWhen: { setting: 'aiThinking', value: 'true' },
  },
  {
    name: 'chatSystemPrompt',
    label: 'Chat System Prompt',
    type: 'text',
    description: 'Custom instructions prepended to the AI system prompt',
    defaultValue: '',
    validation: '',
  },
  {
    name: 'aiMaxTokens',
    label: 'AI Max Tokens',
    type: 'number',
    description: 'Maximum number of tokens the AI can generate per response. Higher values allow larger archigraphs but cost more.',
    defaultValue: 32768,
    validation: '',
  },
];
