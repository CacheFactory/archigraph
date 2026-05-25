import { awsWebappTemplate } from './aws-webapp';
import { cliToolTemplate } from './cli-tool';

export interface Template {
  id: string;
  name: string;
  description: string;
  icon: 'aws-webapp' | 'cli-tool';
  schemaYaml: string;
  dataYaml: string;
}

export const templates: Template[] = [
  awsWebappTemplate,
  cliToolTemplate,
];

export function getTemplate(id: string): Template | undefined {
  return templates.find((t) => t.id === id);
}
