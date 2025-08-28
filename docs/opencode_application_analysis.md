# OpenCode Application Comprehensive Analysis

## Overview

OpenCode is an AI coding agent built for the terminal that provides both CLI and TUI (Terminal User Interface) experiences. It's designed to be provider-agnostic and focuses on terminal UI interactions with AI models.

## Architecture

### Core Components

1. **CLI (Command Line Interface)**
   - Entry point: `packages/opencode/src/index.ts`
   - Uses yargs for command parsing
   - Commands include: run, generate, auth, agent, tui, etc.

2. **TUI (Terminal User Interface)**
   - Built with Bubble Tea framework in Go
   - Components include: textarea, editor, chat, etc.
   - Provides interactive terminal experience

3. **Server**
   - HTTP API using Hono framework
   - Routes for events, app info, config, sessions

4. **Agent System**
   - Agent configurations and permissions
   - Default agents and custom agent generation

5. **Session Management**
   - State management for conversations
   - Session creation, retrieval, and sharing

6. **Tool Registry**
   - Collection of tools available to agents
   - Includes Read, Bash, Grep, Edit, WebFetch, Write tools

## CLI Implementation

### Entry Point (`packages/opencode/src/index.ts`)
- Uses yargs to define CLI commands
- Sets up logging and error handling
- Handles command parsing and execution

### Commands
1. **Run Command** (`packages/opencode/src/cli/cmd/run.ts`)
   - Sends messages to OpenCode
   - Manages sessions, agents, and models
   - Subscribes to message events and outputs results

2. **TUI Command** (`packages/opencode/src/cli/cmd/tui.ts`)
   - Handles project directory switching
   - Manages session and provider checks
   - Starts server and spawns TUI binary
   - Implements auto-update functionality

## TUI Implementation

### Core Components
1. **Editor** (`packages/tui/internal/components/chat/editor.go`)
   - Manages user input and interactions
   - Handles completion insertion
   - Processes paste events for file and image attachments
   - Provides Submit, Clear, and Paste methods

2. **Textarea** (`packages/tui/internal/components/textarea/textarea.go`)
   - Stores content as 2D slice of runes or attachments
   - Supports attachment-aware cursor movement
   - Implements insertion, deletion, and replacement operations
   - Provides accurate attachment position tracking

3. **Attachments** (`packages/tui/internal/components/attachment/attachment.go`)
   - Polymorphic attachment sources (file, symbol, agent, text)
   - Different display formats based on attachment type
   - Base64 encoding for binary content embedding

### TUI Features
- Interactive chat interface
- Attachment handling for files, images, symbols, and agents
- Completion providers for commands, files, symbols, and agents
- Session history management
- Theme support and styling

## Agent System (`packages/opencode/src/agent/agent.ts`)

### Components
1. **Agent Configuration**
   - Schema definition for agent info
   - Default agents with predefined capabilities
   - Permission merging and validation

2. **Agent Generation**
   - AI-powered agent configuration generation
   - Prompt-based agent creation workflow

### Agent Capabilities
- Provider-agnostic model support
- Tool permission management
- Custom agent creation

## Server Implementation (`packages/opencode/src/server/server.ts`)

### Features
1. **HTTP API**
   - Built with Hono framework
   - SSE (Server-Sent Events) for real-time communication

2. **Routes**
   - Events endpoint for SSE communication
   - App info and configuration endpoints
   - Session management endpoints (list, get, create)

3. **Error Handling**
   - Comprehensive error handling with logging
   - Graceful degradation for different error scenarios

## Session Management (`packages/opencode/src/session/index.ts`)

### Components
1. **Session State**
   - Message history tracking
   - Prompt history management
   - Session sharing capabilities

2. **Session Operations**
   - Creation and retrieval
   - Listing available sessions
   - State persistence

## Tool Registry (`packages/opencode/src/tool/registry.ts`)

### Tools
1. **Read Tool** (`packages/opencode/src/tool/read.ts`)
   - Reads file contents with line numbers
   - Validates file types and handles binary files

2. **Bash Tool** (`packages/opencode/src/tool/bash.ts`)
   - Executes shell commands with permission checks
   - Streams command output with metadata
   - Implements command parsing with tree-sitter

3. **Grep Tool** (`packages/opencode/src/tool/grep.ts`)
   - Searches file contents using ripgrep
   - Supports regex patterns and file inclusion
   - Returns formatted match results

4. **Edit Tool** (`packages/opencode/src/tool/edit.ts`)
   - Modifies file contents by replacing text
   - Supports multiple replacer strategies
   - Emits file edit events and updates diagnostics

5. **WebFetch Tool** (`packages/opencode/src/tool/webfetch.ts`)
   - Fetches web content with URL validation
   - Supports different output formats (text, markdown, HTML)
   - Implements content size limits and timeouts

6. **Write Tool** (`packages/opencode/src/tool/write.ts`)
   - Writes content to files
   - Handles file existence checks and permissions
   - Updates diagnostics and emits file events

## Key Features

### Provider Agnosticism
- Supports multiple AI providers
- Flexible model selection
- Consistent API across providers

### Attachment System
- Inline attachment support in text editor
- Multiple attachment types (files, images, symbols, agents)
- Base64 encoding for binary content
- Accurate position tracking and rendering

### Completion Providers
- File path completion
- Symbol completion
- Agent completion
- Command completion

### Session Management
- Persistent conversation history
- Session sharing capabilities
- State restoration

## Technical Stack

### Backend
- **Language**: TypeScript (Node.js) and Go
- **Frameworks**: Hono (HTTP API), Bubble Tea (TUI)
- **Dependencies**: Various npm packages and Go libraries

### Frontend/TUI
- **Framework**: Bubble Tea (Go TUI framework)
- **Styling**: Lip Gloss for terminal styling
- **Components**: Custom components built on Bubble Tea primitives

## Configuration Files

1. **package.json**: Monorepo configuration with workspaces
2. **opencode.json**: MCP (Model Control Plane) contexts configuration
3. **.env**: Environment variables for API keys and configuration

## Development Workflow

1. **CLI Usage**: Direct command execution for simple tasks
2. **TUI Mode**: Interactive terminal interface for complex workflows
3. **Agent Customization**: Creation and modification of agent capabilities
4. **Tool Integration**: Registry-based tool management for agents
