/**
 * Default sub-archigraph for the Form Editor (ui.form-editor) screen.
 * Shows the internal structure of the drag-drop form builder:
 * question palette, canvas, settings panel, and key interactions.
 */
export const DEFAULT_SUB_ARCHIGRAPH_YAML = `\
archigraph: "0.3"

meta:
  system: "Form Editor - Internal View"
  description: "Internal structure of the FormForge form editor showing the question palette, drag-drop canvas, settings panels, live preview, and key user interactions."

nodes:
  # ── Panels ──
  - id: panel.question-palette
    kind: ui
    layer: ui
    name: "Question Palette"
    tags: ["panel", "palette"]
    x:
      ui:
        pageType: "list"
        components: "QuestionTypeCard (short text, long text, multiple choice, checkbox, dropdown, rating, date, file upload, email, number, phone)"
      docs:
        description: "Left sidebar showing available question types. User drags a question type onto the canvas to add it to the form. Grouped by category: Text, Choice, Data, Special."

  - id: panel.canvas
    kind: ui
    layer: ui
    name: "Drag-Drop Canvas"
    tags: ["panel", "editor", "dnd"]
    x:
      ui:
        pageType: "editor"
        stateManagement: "React DnD + Zustand form store"
        components: "QuestionBlock, DragHandle, DropZone, PlaceholderBlock, InlineEditor"
      docs:
        description: "Center panel where questions are arranged. Supports drag-drop reordering, inline title editing, and click-to-configure. Each question renders as a card with type icon, title, and required badge."

  - id: panel.question-settings
    kind: ui
    layer: ui
    name: "Question Settings"
    tags: ["panel", "settings", "sidebar"]
    x:
      ui:
        pageType: "form"
        stateManagement: "Zustand form store (selected question)"
        components: "QuestionTypeSelector, TitleInput, DescriptionInput, RequiredToggle, ChoiceEditor, ValidationRules, ConditionalLogic"
      docs:
        description: "Right sidebar that appears when a question is selected. Shows settings specific to the question type: choices for MCQ, validation rules, conditional logic, placeholder text."

  - id: panel.form-settings
    kind: ui
    layer: ui
    name: "Form Settings"
    tags: ["panel", "settings"]
    x:
      ui:
        pageType: "settings"
        components: "ThemePicker, SubmitButtonText, SuccessMessage, RedirectURL, NotificationEmails, BrandingToggle"
      docs:
        description: "Drawer/modal for form-level settings: theme colors, submit button text, thank-you message, redirect URL after submission, email notifications, branding."

  - id: panel.preview
    kind: ui
    layer: ui
    name: "Live Preview"
    tags: ["panel", "preview"]
    x:
      ui:
        pageType: "form"
        stateManagement: "Derived from form store (read-only)"
        components: "FormRenderer (same component used in embed SDK), DeviceToggle (desktop/mobile)"
      docs:
        description: "Live preview panel showing the form as respondents will see it. Updates in real-time as the user edits. Toggle between desktop and mobile viewport."

  # ── Interactions ──
  - id: interaction.add-question
    kind: interaction
    layer: ui
    name: "Add Question"
    x:
      interaction:
        action: "Drag question type from palette onto canvas, or click to append"
        element: "QuestionTypeCard + DropZone"
        trigger: "drag"
        successBehavior: "New question block appears on canvas at drop position. Question settings panel opens for the new question."
        errorBehavior: "If form limit reached (free plan: 10 questions), show upgrade prompt."
        loading: "optimistic"
      docs:
        description: "Primary way to add questions. Drag from palette to a specific position, or click to append at the end."

  - id: interaction.reorder
    kind: interaction
    layer: ui
    name: "Reorder Questions"
    x:
      interaction:
        action: "Drag question block to new position on canvas"
        element: "DragHandle on QuestionBlock"
        trigger: "drag"
        successBehavior: "Question moves to new position. Canvas re-renders. Preview updates. Auto-save triggered."
        loading: "optimistic"
      docs:
        description: "Reorder questions by dragging the handle on any question block. Drop zones highlight valid positions."

  - id: interaction.configure-question
    kind: interaction
    layer: ui
    name: "Configure Question"
    x:
      interaction:
        action: "Click question block on canvas to select it"
        element: "QuestionBlock"
        trigger: "click"
        successBehavior: "Question highlighted on canvas. Settings panel opens on right with question-specific options."
        loading: "instant"
      docs:
        description: "Select a question to edit its settings. The right panel shows type-specific configuration: choices for MCQ, validation rules, conditional logic."

  - id: interaction.set-logic
    kind: interaction
    layer: ui
    name: "Set Conditional Logic"
    x:
      interaction:
        action: "Open logic builder for a question"
        element: "Logic tab in question settings"
        trigger: "click"
        successBehavior: "Logic builder opens showing if/then rules. E.g., 'If Q1 = Yes, show Q3'. Preview updates to reflect logic."
        errorBehavior: "Circular logic detected: show warning and prevent save."
      docs:
        description: "Configure conditional display logic. Show/hide questions based on previous answers. Supports AND/OR conditions."

  - id: interaction.preview
    kind: interaction
    layer: ui
    name: "Toggle Preview"
    x:
      interaction:
        action: "Click preview toggle or resize preview panel"
        element: "PreviewToggle button"
        trigger: "click"
        successBehavior: "Preview panel expands/collapses. Device viewport toggle appears (desktop/tablet/mobile)."
      docs:
        description: "Toggle the live preview panel visibility. When open, shows real-time rendering of the form."

  - id: interaction.publish
    kind: interaction
    layer: ui
    name: "Publish Form"
    x:
      interaction:
        action: "Click publish button"
        element: "PublishButton"
        trigger: "click"
        successBehavior: "Form validated, version incremented, published snapshot created. Success modal shows embed code and share link."
        errorBehavior: "Validation errors highlighted on canvas (e.g., empty question titles, no choices in MCQ). Error summary shown."
        loading: "spinner"
      docs:
        description: "Validates the form structure, creates a published snapshot, and generates embed code. Requires at least one question. Shows publish confirmation with embed code."

  # ── API Endpoints (used from editor) ──
  - id: interface.save-form
    kind: interface
    layer: api
    name: "PUT /api/forms/{id}"
    x:
      api:
        method: "PUT"
        path: "/api/forms/{id}"
        auth: "jwt"

  - id: interface.get-form
    kind: interface
    layer: api
    name: "GET /api/forms/{id}"
    x:
      api:
        method: "GET"
        path: "/api/forms/{id}"
        auth: "jwt"

  - id: interface.publish-form
    kind: interface
    layer: api
    name: "POST /api/forms/{id}/publish"
    x:
      api:
        method: "POST"
        path: "/api/forms/{id}/publish"
        auth: "jwt"

edges:
  # Panel containment of interactions
  - kind: contains
    layer: ui
    from: panel.question-palette
    to: interaction.add-question

  - kind: contains
    layer: ui
    from: panel.canvas
    to: interaction.reorder

  - kind: contains
    layer: ui
    from: panel.canvas
    to: interaction.configure-question

  - kind: contains
    layer: ui
    from: panel.question-settings
    to: interaction.set-logic

  - kind: contains
    layer: ui
    from: panel.preview
    to: interaction.preview

  - kind: contains
    layer: ui
    from: panel.canvas
    to: interaction.publish

  # Interactions trigger API calls
  - kind: triggers
    layer: api
    from: interaction.reorder
    to: interface.save-form
    x:
      protocol: "https"
      http: { method: "PUT", path: "/api/forms/{id}" }
      payload: { format: "json", fields: "questions (reordered)" }
      docs: { description: "Auto-save form after question reorder (debounced 2s)" }

  - kind: triggers
    layer: api
    from: interaction.configure-question
    to: interface.save-form
    x:
      protocol: "https"
      http: { method: "PUT", path: "/api/forms/{id}" }
      payload: { format: "json", fields: "questions (updated settings)" }
      docs: { description: "Auto-save form after question settings change (debounced 2s)" }

  - kind: triggers
    layer: api
    from: interaction.add-question
    to: interface.save-form
    x:
      protocol: "https"
      http: { method: "PUT", path: "/api/forms/{id}" }
      payload: { format: "json", fields: "questions (new question added)" }

  - kind: triggers
    layer: api
    from: interaction.publish
    to: interface.publish-form
    x:
      protocol: "https"
      http: { method: "POST", path: "/api/forms/{id}/publish" }
      docs: { description: "Validate and publish form, create version snapshot" }

  # Navigation between panels
  - kind: navigates
    layer: ui
    from: interaction.configure-question
    to: panel.question-settings
    x:
      docs: { description: "Clicking a question opens its settings in the right panel" }

  - kind: navigates
    layer: ui
    from: interaction.set-logic
    to: panel.form-settings
    x:
      docs: { description: "Logic builder can link to form-level settings" }
`;
