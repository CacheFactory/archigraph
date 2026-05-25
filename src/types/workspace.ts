export interface SchemaEntry {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentEntry {
  id: string;
  schemaId: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}
