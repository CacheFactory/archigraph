import type { ResolvedFieldDef, ResolvedSchema, FieldContext } from '../../types/schema';
import type { FormSection } from '../../types/archigraph';
import {
  getApplicableFields,
  getFieldValue,
  setFieldValue,
  setNestedValue,
} from '../../lib/schema/fieldResolver';
import { TextField } from './TextField';
import { SelectField } from './SelectField';
import { CheckboxField } from './CheckboxField';
import { NumberField } from './NumberField';
import { TagsField } from './TagsField';
import { JsonField } from './JsonField';
import { ImageField } from './ImageField';
import { UrlField } from './UrlField';
import { CodeField } from './CodeField';
import { MarkdownField } from './MarkdownField';
import { ColorField } from './ColorField';
import { DateField } from './DateField';
import { DurationField } from './DurationField';

interface DynamicFormProps {
  schema: ResolvedSchema;
  entityType: 'node' | 'edge';
  kind: string;
  layer?: string;
  data: Record<string, unknown>;
  onChange: (data: Record<string, unknown>) => void;
  errors?: Record<string, string>;
}

export function DynamicForm({
  schema,
  entityType,
  kind,
  layer,
  data,
  onChange,
  errors = {},
}: DynamicFormProps) {
  const context: FieldContext = { entityType, kind, layer };

  // Get form layout if available
  const formLayout =
    entityType === 'node'
      ? schema.forms.nodesByKind[kind]
      : schema.forms.edgesByKind[kind];

  // Get applicable custom fields
  const applicableFields = getApplicableFields(schema, context);

  // Update a field value
  const updateField = (field: ResolvedFieldDef, value: unknown) => {
    const newData = { ...data };
    setFieldValue(newData, field, value);
    onChange(newData);
  };

  // Update a core property
  const updateProperty = (path: string, value: unknown) => {
    const newData = { ...data };
    setNestedValue(newData, path, value);
    onChange(newData);
  };

  // Render a single field
  const renderField = (field: ResolvedFieldDef) => {
    const value = getFieldValue(data, field);
    const error = errors[field.key];

    switch (field.ui.widget) {
      case 'select':
        return (
          <SelectField
            key={field.key}
            label={field.label}
            value={String(value || '')}
            onChange={(v) => updateField(field, v)}
            options={(field.enum || []).map((opt) => ({
              value: String(opt),
              label: String(opt),
            }))}
            placeholder="Select..."
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
          />
        );

      case 'checkbox':
        return (
          <CheckboxField
            key={field.key}
            label={field.label}
            checked={Boolean(value)}
            onChange={(v) => updateField(field, v)}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
          />
        );

      case 'number':
        return (
          <NumberField
            key={field.key}
            label={field.label}
            value={value as number | undefined}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
          />
        );

      case 'tags':
        return (
          <TagsField
            key={field.key}
            label={field.label}
            value={(value as string[]) || []}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
          />
        );

      case 'json':
        return (
          <JsonField
            key={field.key}
            label={field.label}
            value={value}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
          />
        );

      case 'textarea':
        return (
          <TextField
            key={field.key}
            label={field.label}
            value={String(value || '')}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
            multiline
          />
        );

      case 'image':
        return (
          <ImageField
            key={field.key}
            label={field.label}
            value={String(value || '')}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
          />
        );

      case 'url':
        return (
          <UrlField
            key={field.key}
            label={field.label}
            value={String(value || '')}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
          />
        );

      case 'code':
        return (
          <CodeField
            key={field.key}
            label={field.label}
            value={String(value || '')}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
            language={field.format}
          />
        );

      case 'markdown':
        return (
          <MarkdownField
            key={field.key}
            label={field.label}
            value={String(value || '')}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
          />
        );

      case 'color':
        return (
          <ColorField
            key={field.key}
            label={field.label}
            value={String(value || '')}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
          />
        );

      case 'date':
        return (
          <DateField
            key={field.key}
            label={field.label}
            value={String(value || '')}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
            includeTime={false}
          />
        );

      case 'datetime':
        return (
          <DateField
            key={field.key}
            label={field.label}
            value={String(value || '')}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
            includeTime={true}
          />
        );

      case 'duration':
        return (
          <DurationField
            key={field.key}
            label={field.label}
            value={String(value || '')}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
          />
        );

      default:
        return (
          <TextField
            key={field.key}
            label={field.label}
            value={String(value || '')}
            onChange={(v) => updateField(field, v)}
            required={field.required}
            readOnly={field.readOnly}
            error={error}
            description={field.description}
          />
        );
    }
  };

  // Render core fields (id, kind, layer, etc.)
  const renderCoreFields = () => {
    if (entityType === 'node') {
      return (
        <>
          <TextField
            label="ID"
            value={String(data.id || '')}
            onChange={(v) => updateProperty('id', v)}
            required
            error={errors.id}
            description="Unique identifier for the node"
          />
          <TextField
            label="Name"
            value={String(data.name || '')}
            onChange={(v) => updateProperty('name', v)}
            description="Display name"
          />
          <SelectField
            label="Kind"
            value={String(data.kind || '')}
            onChange={(v) => updateProperty('kind', v)}
            options={Object.entries(schema.nodeKinds).map(([id, def]) => ({
              value: id,
              label: def.label,
            }))}
            required
            error={errors.kind}
          />
          <SelectField
            label="Layer"
            value={String(data.layer || '')}
            onChange={(v) => updateProperty('layer', v)}
            options={Object.entries(schema.layers).map(([id, def]) => ({
              value: id,
              label: def.label,
            }))}
            required
            error={errors.layer}
          />
          <TextField
            label="Type"
            value={String(data.type || '')}
            onChange={(v) => updateProperty('type', v)}
            description="Sub-type classification"
          />
          <TagsField
            label="Tags"
            value={(data.tags as string[]) || []}
            onChange={(v) => updateProperty('tags', v.length > 0 ? v : undefined)}
          />
        </>
      );
    } else {
      // Edge
      return (
        <>
          <SelectField
            label="Kind"
            value={String(data.kind || '')}
            onChange={(v) => updateProperty('kind', v)}
            options={Object.entries(schema.edgeKinds).map(([id, def]) => ({
              value: id,
              label: def.label,
            }))}
            required
            error={errors.kind}
          />
          <TextField
            label="From"
            value={String(data.from || '')}
            onChange={(v) => updateProperty('from', v)}
            required
            error={errors.from}
            description="Source node ID"
          />
          <TextField
            label="To"
            value={String(data.to || '')}
            onChange={(v) => updateProperty('to', v)}
            required
            error={errors.to}
            description="Target node ID"
          />
          <SelectField
            label="Layer"
            value={String(data.layer || '')}
            onChange={(v) => updateProperty('layer', v || undefined)}
            options={[
              { value: '', label: 'None' },
              ...Object.entries(schema.layers).map(([id, def]) => ({
                value: id,
                label: def.label,
              })),
            ]}
          />
          <TextField
            label="Type"
            value={String(data.type || '')}
            onChange={(v) => updateProperty('type', v || undefined)}
          />
          <TagsField
            label="Tags"
            value={(data.tags as string[]) || []}
            onChange={(v) => updateProperty('tags', v.length > 0 ? v : undefined)}
          />
        </>
      );
    }
  };

  // If we have a form layout, use it
  if (formLayout && formLayout.sections) {
    return (
      <div className="space-y-6">
        {formLayout.sections.map((section, idx) => (
          <FormSectionComponent
            key={idx}
            section={section}
            schema={schema}
            entityType={entityType}
            data={data}
            onChange={onChange}
            errors={errors}
            applicableFields={applicableFields}
          />
        ))}
      </div>
    );
  }

  // Default layout: core fields first, then custom fields grouped by section
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium text-gray-400 mb-3">Core Properties</h3>
        <div className="space-y-4">{renderCoreFields()}</div>
      </div>

      {applicableFields.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-400 mb-3">Custom Fields</h3>
          <div className="space-y-4">
            {applicableFields.map((field) => renderField(field))}
          </div>
        </div>
      )}
    </div>
  );
}

interface FormSectionComponentProps {
  section: FormSection;
  schema: ResolvedSchema;
  entityType: 'node' | 'edge';
  data: Record<string, unknown>;
  onChange: (data: Record<string, unknown>) => void;
  errors: Record<string, string>;
  applicableFields: ResolvedFieldDef[];
}

function FormSectionComponent({
  section,
  schema,
  entityType,
  data,
  onChange,
  errors,
  applicableFields,
}: FormSectionComponentProps) {
  const updateProperty = (path: string, value: unknown) => {
    const newData = { ...data };
    setNestedValue(newData, path, value);
    onChange(newData);
  };

  const renderFieldByKey = (fieldKey: string) => {
    // Check if it's a core field
    const coreFields: Record<string, () => React.ReactNode> = {
      id: () => (
        <TextField
          key="id"
          label="ID"
          value={String(data.id || '')}
          onChange={(v) => updateProperty('id', v)}
          required
          error={errors.id}
        />
      ),
      name: () => (
        <TextField
          key="name"
          label="Name"
          value={String(data.name || '')}
          onChange={(v) => updateProperty('name', v)}
        />
      ),
      kind: () => (
        <SelectField
          key="kind"
          label="Kind"
          value={String(data.kind || '')}
          onChange={(v) => updateProperty('kind', v)}
          options={
            entityType === 'node'
              ? Object.entries(schema.nodeKinds).map(([id, def]) => ({
                  value: id,
                  label: def.label,
                }))
              : Object.entries(schema.edgeKinds).map(([id, def]) => ({
                  value: id,
                  label: def.label,
                }))
          }
          required
          error={errors.kind}
        />
      ),
      layer: () => (
        <SelectField
          key="layer"
          label="Layer"
          value={String(data.layer || '')}
          onChange={(v) => updateProperty('layer', v || undefined)}
          options={Object.entries(schema.layers).map(([id, def]) => ({
            value: id,
            label: def.label,
          }))}
          required={entityType === 'node'}
          error={errors.layer}
        />
      ),
      type: () => (
        <TextField
          key="type"
          label="Type"
          value={String(data.type || '')}
          onChange={(v) => updateProperty('type', v || undefined)}
        />
      ),
      tags: () => (
        <TagsField
          key="tags"
          label="Tags"
          value={(data.tags as string[]) || []}
          onChange={(v) => updateProperty('tags', v.length > 0 ? v : undefined)}
        />
      ),
      from: () => (
        <TextField
          key="from"
          label="From"
          value={String(data.from || '')}
          onChange={(v) => updateProperty('from', v)}
          required
          error={errors.from}
        />
      ),
      to: () => (
        <TextField
          key="to"
          label="To"
          value={String(data.to || '')}
          onChange={(v) => updateProperty('to', v)}
          required
          error={errors.to}
        />
      ),
    };

    if (coreFields[fieldKey]) {
      return coreFields[fieldKey]();
    }

    // Check if it's a custom field
    const customField = applicableFields.find((f) => f.key === fieldKey);
    if (customField) {
      const value = getFieldValue(data, customField);
      const error = errors[customField.key];

      const updateCustomField = (v: unknown) => {
        const newData = { ...data };
        setFieldValue(newData, customField, v);
        onChange(newData);
      };

      // Render based on widget type
      switch (customField.ui.widget) {
        case 'select':
          return (
            <SelectField
              key={customField.key}
              label={customField.label}
              value={String(value || '')}
              onChange={updateCustomField}
              options={(customField.enum || []).map((opt) => ({
                value: String(opt),
                label: String(opt),
              }))}
              placeholder="Select..."
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
            />
          );
        case 'checkbox':
          return (
            <CheckboxField
              key={customField.key}
              label={customField.label}
              checked={Boolean(value)}
              onChange={updateCustomField}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
            />
          );
        case 'number':
          return (
            <NumberField
              key={customField.key}
              label={customField.label}
              value={value as number | undefined}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
            />
          );
        case 'tags':
          return (
            <TagsField
              key={customField.key}
              label={customField.label}
              value={(value as string[]) || []}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
            />
          );
        case 'json':
          return (
            <JsonField
              key={customField.key}
              label={customField.label}
              value={value}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
            />
          );
        case 'textarea':
          return (
            <TextField
              key={customField.key}
              label={customField.label}
              value={String(value || '')}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
              multiline
            />
          );
        case 'image':
          return (
            <ImageField
              key={customField.key}
              label={customField.label}
              value={String(value || '')}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
            />
          );
        case 'url':
          return (
            <UrlField
              key={customField.key}
              label={customField.label}
              value={String(value || '')}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
            />
          );
        case 'code':
          return (
            <CodeField
              key={customField.key}
              label={customField.label}
              value={String(value || '')}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
              language={customField.format}
            />
          );
        case 'markdown':
          return (
            <MarkdownField
              key={customField.key}
              label={customField.label}
              value={String(value || '')}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
            />
          );
        case 'color':
          return (
            <ColorField
              key={customField.key}
              label={customField.label}
              value={String(value || '')}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
            />
          );
        case 'date':
          return (
            <DateField
              key={customField.key}
              label={customField.label}
              value={String(value || '')}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
              includeTime={false}
            />
          );
        case 'datetime':
          return (
            <DateField
              key={customField.key}
              label={customField.label}
              value={String(value || '')}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
              includeTime={true}
            />
          );
        case 'duration':
          return (
            <DurationField
              key={customField.key}
              label={customField.label}
              value={String(value || '')}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
            />
          );
        default:
          return (
            <TextField
              key={customField.key}
              label={customField.label}
              value={String(value || '')}
              onChange={updateCustomField}
              required={customField.required}
              readOnly={customField.readOnly}
              error={error}
              description={customField.description}
            />
          );
      }
    }

    return null;
  };

  return (
    <div>
      <h3 className="text-sm font-medium text-gray-400 mb-3">{section.title}</h3>
      {section.description && (
        <p className="text-xs text-gray-500 mb-3">{section.description}</p>
      )}
      <div className="space-y-4">
        {section.fields.map((fieldKey) => renderFieldByKey(fieldKey))}
      </div>
    </div>
  );
}
