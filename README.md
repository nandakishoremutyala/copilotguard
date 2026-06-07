# CopilotGuard

A VS Code extension and API server project for reducing AI token usage and improving prompt quality for GitHub Copilot, Claude Code, Cursor, and other coding assistants.

## Prerequisites

- Node.js 18+ (LTS recommended)
- pnpm installed globally: https://pnpm.io/
- Visual Studio Code

## Setup

1. Open the repository root in a terminal.
2. Install dependencies for the workspace:

   ```bash
   pnpm install
   ```

## Build

From the repository root, build all packages and apps:

```bash
pnpm -w run build
```

If you want to build only the workspace packages and apps without the root package itself, use:

```bash
pnpm -w --filter "./apps/**" --filter "./packages/**" run build
```

## Run Locally

Start the API server in one terminal:

```bash
pnpm --filter @copilotguard/api-server dev
```

Start the VS Code extension development host in another terminal or use the built-in VS Code debugger:

```bash
pnpm --filter @copilotguard/vscode-extension dev
```

This script builds the extension and launches VS Code in extension development mode. The extension will load under the CopilotGuard commands in the command palette.

Then use the unified dashboard UI via:

- `CopilotGuard: Open Dashboard`

From the dashboard you can enter a prompt, run prompt analysis, and run workspace context analysis in one place. `CopilotGuard: Analyze Prompt` and `CopilotGuard: Analyze Context` also open the dashboard with the relevant focus.

## Test

Run all workspace tests from the root:

```bash
pnpm -w run test
```

Run tests for a specific package or app:

```bash
pnpm --filter @copilotguard/prompt-engine test
pnpm --filter @copilotguard/context-engine test
pnpm --filter @copilotguard/api-server test
pnpm --filter @copilotguard/vscode-extension test
```

## Developer Workflow

1. Install dependencies with `pnpm install`.
2. Build the workspace with `pnpm -w run build`.
3. Run the API server and extension locally using the dev scripts above.
4. Open source files in `packages/` or `apps/vscode-extension/src/` and make changes.
5. Re-run the relevant package test command after changes.

## Package Structure

- `packages/prompt-engine`: prompt normalization, intent detection, compression, token estimation
- `packages/context-engine`: workspace scanning, file pruning, context budgeting
- `packages/shared-types`: shared TypeScript types and workspace dependencies
- `apps/api-server`: Fastify server exposing analysis endpoints
- `apps/vscode-extension`: VS Code extension with commands and dashboard webview

## Notes

- The extension uses `vitest` for unit testing.
- The API server and packages also use `vitest`.
- Build and test scripts are configured for the pnpm workspace root.
