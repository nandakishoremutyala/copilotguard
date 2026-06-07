# CopilotGuard VS Code Extension

Helps developers reduce AI token usage and improve prompt quality before sending requests to coding assistants.

## Features

- **Prompt Intelligence**: Analyzes, normalizes, and optimizes your prompts
- **Context Intelligence**: Scans workspace, selects relevant files, budgets context tokens
- **Token Estimation**: Shows token savings before sending to AI assistants
- **Local API**: Runs entirely locally on your machine

## Usage

1. Open Command Palette (Ctrl+Shift+P)
2. Run one of:
   - **CopilotGuard: Open Dashboard** - Open the unified dashboard with prompt and context analysis tools
   - **CopilotGuard: Analyze Prompt** - Open the dashboard and focus the prompt editor
   - **CopilotGuard: Analyze Context** - Open the dashboard and focus the context scanner

## Extension Dev

Run the extension in the VS Code extension development host:

```bash
pnpm --filter @copilotguard/vscode-extension dev
```

This script builds the extension and then opens VS Code in extension development mode. Ensure the `code` CLI is installed and available in your shell.

## Requirements

- VS Code 1.60+
- Local API server running on http://127.0.0.1:5478

## Setup

1. Start the API server: `pnpm --filter @copilotguard/api-server dev`
2. Install this extension
3. Run commands from Command Palette

## License

MIT
