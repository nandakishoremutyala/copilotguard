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
   - **CopilotGuard: Analyze Prompt** - Analyze a prompt for clarity, intent, and token savings
   - **CopilotGuard: Analyze Context** - Scan workspace and select optimal files for context
   - **CopilotGuard: Open Dashboard** - View analysis results

## Requirements

- VS Code 1.60+
- Local API server running on http://127.0.0.1:5478

## Setup

1. Start the API server: `pnpm --filter @copilotguard/api-server dev`
2. Install this extension
3. Run commands from Command Palette

## License

MIT
