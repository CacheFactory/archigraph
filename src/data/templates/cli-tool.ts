import type { Template } from './index';

const schemaYaml = `\
schemaVersion: "1.0"

meta:
  name: "CLI Tool Schema"
  description: "Architecture schema for complex command-line programs — commands, plugins, config, I/O, and process management"
  version: "1.0"

layers:
  user:
    label: "User"
    order: 10
    ui: { color: "#42A5F5" }
  commands:
    label: "Commands"
    order: 20
    ui: { color: "#FF9800" }
  core:
    label: "Core"
    order: 30
    ui: { color: "#9C27B0" }
  plugins:
    label: "Plugins"
    order: 40
    ui: { color: "#4CAF50" }
  config:
    label: "Config"
    order: 50
    ui: { color: "#FFC107" }
  io:
    label: "I/O"
    order: 60
    ui: { color: "#00BCD4" }
  process:
    label: "Process"
    order: 70
    ui: { color: "#F44336" }
  code:
    label: "Code"
    order: 80
    ui: { color: "#607D8B" }

nodeKinds:
  actor:
    label: "Actor"
    description: "User or calling process"
    ui: { shape: "ellipse", color: "#42A5F5" }
  command:
    label: "Command"
    description: "CLI command or subcommand"
    implementable: true
    buildPrompt: |
      This is a CLI command or subcommand. Focus on:
      - Argument parsing and flag definitions (yargs, commander, clap, cobra, etc.)
      - Input validation with clear, actionable error messages
      - Help text and usage examples for --help output
      - Exit codes: 0 for success, 1 for user error, 2 for system error
      - Stdout for program output (pipeable), stderr for diagnostics and progress
      - Subcommand registration if this is a parent command
      - Integration with internal modules via dependency injection or direct import
    ui: { shape: "round-rectangle", color: "#FF9800" }
  module:
    label: "Module"
    description: "Internal module or subsystem"
    implementable: true
    buildPrompt: |
      This is an internal module or subsystem of the CLI tool. Focus on:
      - Clean public API (exported functions/classes) that commands consume
      - Separation from I/O: accept data as parameters, return results — let callers handle stdin/stdout
      - Unit-testable design: inject dependencies (file system, network, config) rather than importing globals
      - Error types: define domain-specific errors that callers can catch and translate to user messages
      - Configuration: accept config objects rather than reading env vars or files directly
    ui: { shape: "ellipse", color: "#9C27B0" }
  plugin:
    label: "Plugin"
    description: "Extension or plugin"
    implementable: true
    buildPrompt: |
      This is a plugin or extension for the CLI tool. Focus on:
      - Plugin interface implementation: hooks, lifecycle methods, or event handlers defined by the host
      - Registration mechanism: how the plugin is discovered and loaded (config file, directory scan, package.json)
      - Isolated scope: plugins should not mutate global state or interfere with other plugins
      - Versioned API contract between host and plugin
      - Error isolation: plugin failures should not crash the host process
    ui: { shape: "round-tag", color: "#4CAF50" }
  config:
    label: "Config"
    description: "Config file, env var, or flag set"
    ui: { shape: "diamond", color: "#FFC107" }
  datastore:
    label: "Datastore"
    description: "Local file, database, or cache"
    ui: { shape: "hexagon", color: "#795548" }
  stream:
    label: "Stream"
    description: "stdin/stdout/stderr or pipe"
    ui: { shape: "barrel", color: "#00BCD4" }
  process:
    label: "Process"
    description: "Child process, daemon, or external tool"
    ui: { shape: "rectangle", color: "#F44336" }
  boundary:
    label: "Boundary"
    description: "Process or security boundary"
    ui: { shape: "rectangle", color: "#607D8B" }
  artifact:
    label: "Artifact"
    description: "Man page, README, or spec"
    ui: { shape: "round-tag", color: "#78909C" }
  code:
    label: "Code"
    description: "Repo, module, or function"
    ui: { shape: "round-rectangle", color: "#607D8B" }

edgeKinds:
  invokes:
    label: "Invokes"
    ui: { color: "#FF9800" }
  calls:
    label: "Calls"
    ui: { color: "#9C27B0" }
  reads:
    label: "Reads"
    ui: { color: "#4CAF50" }
  writes:
    label: "Writes"
    ui: { color: "#F44336" }
  pipes:
    label: "Pipes"
    ui: { color: "#00BCD4" }
  spawns:
    label: "Spawns"
    ui: { color: "#E91E63" }
  configures:
    label: "Configures"
    ui: { color: "#FFC107" }
  extends:
    label: "Extends"
    ui: { color: "#4CAF50" }
  implements:
    label: "Implements"
    semantic: implementation
    ui: { color: "#607D8B" }
  references:
    label: "References"
    ui: { color: "#78909C" }
  contains:
    label: "Contains"
    semantic: containment
    ui: { color: "#90A4AE" }
  emits:
    label: "Emits"
    ui: { color: "#42A5F5" }
  parses:
    label: "Parses"
    ui: { color: "#795548" }

connectionRules:
  invokes:
    - from: [actor]
      to: [command]
    - from: [command]
      to: [command]
  calls:
    - from: [command, module, plugin]
      to: [module, plugin]
  reads:
    - from: [command, module, plugin]
      to: [datastore, config, stream]
  writes:
    - from: [command, module, plugin]
      to: [datastore, stream]
  pipes:
    - from: [command, process, stream]
      to: [command, process, stream]
  spawns:
    - from: [command, module]
      to: [process]
  configures:
    - from: [config]
      to: [command, module, plugin]
  extends:
    - from: [plugin]
      to: [command, module]
  implements:
    - from: [code]
      to: [command, module, plugin]
  references:
    - from: [command, module, artifact]
      to: [artifact]
  contains:
    - from: [boundary]
      to: [command, module, process, datastore, stream]
  emits:
    - from: [command, module, plugin]
      to: [stream]
  parses:
    - from: [command, module]
      to: [config, datastore]

fields:
  x.cli.entrypoint:
    type: string
    label: "Entrypoint"
    description: "CLI entry command or binary name"
    appliesTo: { nodes: true, edges: false, nodeKinds: [command] }
    ui: { widget: "text", section: "CLI", order: 10 }

  x.cli.flags:
    type: string
    label: "Flags"
    description: "Accepted flags and options"
    appliesTo: { nodes: true, edges: false, nodeKinds: [command] }
    ui: { widget: "textarea", section: "CLI", order: 20 }

  x.cli.exitCodes:
    type: string
    label: "Exit Codes"
    description: "Documented exit codes"
    appliesTo: { nodes: true, edges: false, nodeKinds: [command] }
    ui: { widget: "textarea", section: "CLI", order: 30 }

  x.process.signal:
    type: string
    label: "Signal"
    description: "Process signal (SIGTERM, SIGINT, etc.)"
    enum: [SIGTERM, SIGINT, SIGKILL, SIGHUP, SIGUSR1, SIGUSR2]
    appliesTo: { edges: true, nodes: false }
    ui: { widget: "select", section: "Process", order: 10 }

  x.process.timeout:
    type: string
    label: "Timeout"
    description: "Operation timeout"
    appliesTo: { nodes: true, edges: true }
    ui: { widget: "text", section: "Process", order: 20 }

  x.config.format:
    type: string
    label: "Format"
    description: "Config file format"
    enum: [json, yaml, toml, ini, env, args]
    appliesTo: { nodes: true, edges: false, nodeKinds: [config] }
    ui: { widget: "select", section: "Config", order: 10 }

  x.config.envVar:
    type: string
    label: "Environment Variable"
    description: "Associated environment variable name"
    appliesTo: { nodes: true, edges: false, nodeKinds: [config] }
    ui: { widget: "text", section: "Config", order: 20 }

  x.io.encoding:
    type: string
    label: "Encoding"
    description: "Data encoding"
    enum: [utf-8, binary, json, csv, protobuf]
    appliesTo: { nodes: true, edges: true }
    ui: { widget: "select", section: "I/O", order: 10 }

  x.io.streaming:
    type: boolean
    label: "Streaming"
    description: "Whether data is streamed"
    appliesTo: { edges: true, nodes: false }
    ui: { widget: "checkbox", section: "I/O", order: 20 }
    default: false

validation:
  requiredByNodeKind:
    command: [x.cli.entrypoint]
    config: [x.config.format]

forms:
  nodesByKind:
    command:
      title: "Command"
      sections:
        - title: "Identity"
          fields: [id, name, kind, layer, tags]
        - title: "CLI"
          fields: [x.cli.entrypoint, x.cli.flags, x.cli.exitCodes]
    config:
      title: "Config"
      sections:
        - title: "Identity"
          fields: [id, name, kind, layer, tags]
        - title: "Config"
          fields: [x.config.format, x.config.envVar]
    process:
      title: "Process"
      sections:
        - title: "Identity"
          fields: [id, name, kind, layer, tags]
        - title: "Process"
          fields: [x.process.timeout]
  edgesByKind:
    pipes:
      title: "Pipe"
      sections:
        - title: "Core"
          fields: [kind, from, to, layer, type, tags]
        - title: "I/O"
          fields: [x.io.encoding, x.io.streaming]
    spawns:
      title: "Spawn"
      sections:
        - title: "Core"
          fields: [kind, from, to, layer, type, tags]
        - title: "Process"
          fields: [x.process.signal, x.process.timeout]

aiPrompt: |
  You are designing command-line tool architectures. Follow these conventions:

  ARCHITECTURE STYLE
  - Model the full invocation path: Actor → Command → Core modules → I/O/Config/Plugins
  - Separate concerns across layers: user (who invokes), commands (CLI surface), core (business logic), plugins (extensions), config (settings/env), io (files/streams/network), process (subprocesses/signals), code (traceability)
  - Every command should connect to the core modules it orchestrates

  NAMING CONVENTIONS
  - Command nodes: cmd.{name} or cmd.{parent}.{subcommand} for subcommands
  - Core modules: core.{module_name}
  - Plugins: plugin.{name}
  - Config nodes: config.{scope} (e.g., config.global, config.project)
  - I/O nodes: io.{type}.{name} (e.g., io.file.output, io.stream.stdin)
  - Process nodes: proc.{name}
  - Code nodes: code.{type}.{name}

  COMMAND DESIGN
  - Each CLI command or subcommand gets its own node (kind: command)
  - Commands should specify their type: root, subcommand, or alias
  - Connect commands to the core modules they use with "invokes" edges
  - Group related subcommands under a parent command using "contains" edges

  PLUGIN SYSTEM
  - Model the plugin interface as a separate node (kind: module, type: plugin_api)
  - Connect plugins to the core via "extends" edges
  - Plugins "reads" config and "pipes" to I/O as needed

  I/O AND PROCESS
  - Model stdin/stdout/stderr as explicit stream nodes when relevant
  - Use "pipes" edges for data flow between processes or between streams
  - Use "spawns" edges when one process creates another
  - Set x.io.encoding (utf8, binary, json, csv) on I/O edges
  - Set x.process.signal on process control edges (SIGTERM, SIGINT, SIGHUP)

  CONFIG
  - Model config sources explicitly: CLI flags, env vars, config files, defaults
  - Use "reads" edges from modules to config nodes
  - Specify config format with type (yaml, toml, json, env)

  CODE TRACEABILITY
  - Map command handlers to their command nodes with "implements" edges
  - Map core logic functions to their module nodes
  - Include repo nodes linking to source repositories

  END-TO-END THINKING
  - When adding a new command, trace it from user invocation through argument parsing, core logic, I/O, and exit
  - Consider error paths: how does the command report failures?
  - Consider config: what settings does the command respect?
  - Consider process lifecycle: signals, timeouts, cleanup
`;

const dataYaml = `\
archigraph: "0.3"

meta:
  system: "New CLI Tool"
  description: "A new command-line tool"
  tags: []

nodes: []

edges: []

views: []

rules: []
`;

export const cliToolTemplate: Template = {
  id: 'cli-tool',
  name: 'CLI Tool',
  description: 'Command-line program — commands, plugins, config, I/O, and process management',
  icon: 'cli-tool',
  schemaYaml,
  dataYaml,
};
