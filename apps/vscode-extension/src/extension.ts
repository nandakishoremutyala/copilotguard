import * as vscode from 'vscode';
import { request as httpRequest } from 'http';
import { request as httpsRequest } from 'https';

const API_ORIGIN = process.env.COPILOTGUARD_API || 'http://127.0.0.1:5478';
let dashboardPanel: vscode.WebviewPanel | undefined;
let statusItem: vscode.StatusBarItem | undefined;

export function activate(context: vscode.ExtensionContext) {
  statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusItem.text = 'CopilotGuard: idle';
  statusItem.show();
  context.subscriptions.push(statusItem);

  const analyzePrompt = vscode.commands.registerCommand('copilotguard.analyzePrompt', () => {
    const panel = createOrShowDashboard();
    panel.webview.postMessage({ type: 'focusPrompt' });
  });

  const analyzeContext = vscode.commands.registerCommand('copilotguard.analyzeContext', () => {
    const panel = createOrShowDashboard();
    panel.webview.postMessage({ type: 'focusContext' });
  });

  const openDashboard = vscode.commands.registerCommand('copilotguard.openDashboard', () => {
    createOrShowDashboard();
  });

  context.subscriptions.push(analyzePrompt, analyzeContext, openDashboard);
}

function createOrShowDashboard(): vscode.WebviewPanel {
  const column = vscode.window.activeTextEditor?.viewColumn ?? vscode.ViewColumn.One;

  if (dashboardPanel) {
    dashboardPanel.reveal(column, true);
    return dashboardPanel;
  }

  dashboardPanel = vscode.window.createWebviewPanel('copilotguard.dashboard', 'CopilotGuard', column, {
    enableScripts: true,
  });

  dashboardPanel.webview.html = getWebviewContent();
  dashboardPanel.onDidDispose(() => {
    dashboardPanel = undefined;
  });

  dashboardPanel.webview.onDidReceiveMessage(async (message) => {
    if (!dashboardPanel) return;

    try {
      if (message.type === 'analyzePrompt') {
        await analyzePromptRequest(message.prompt);
      }
      if (message.type === 'analyzeContext') {
        await analyzeContextRequest();
      }
    } catch (error) {
      const messageText = error instanceof Error ? error.message : String(error);
      dashboardPanel.webview.postMessage({ type: 'error', payload: messageText });
      if (statusItem) {
        statusItem.text = 'CopilotGuard: error';
      }
    }
  });

  return dashboardPanel;
}

async function analyzePromptRequest(prompt: string) {
  if (!dashboardPanel) return;

  const trimmed = (prompt || '').trim();
  if (!trimmed) {
    dashboardPanel.webview.postMessage({ type: 'error', payload: 'Please enter a prompt to analyze.' });
    return;
  }

  if (statusItem) {
    statusItem.text = 'CopilotGuard: analyzing prompt...';
  }

  const data = await requestJson(`${API_ORIGIN}/api/prompt/analyze`, { prompt: trimmed });
  dashboardPanel.webview.postMessage({ type: 'promptAnalysis', payload: data });

  if (statusItem) {
    statusItem.text = `CopilotGuard: prompt score ${data.score}`;
  }
}

async function analyzeContextRequest() {
  if (!dashboardPanel) return;

  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    throw new Error('Open a workspace first');
  }

  const workspacePath = workspaceFolders[0].uri.fsPath;
  if (statusItem) {
    statusItem.text = 'CopilotGuard: analyzing context...';
  }

  const data = await requestJson(`${API_ORIGIN}/api/context/analyze`, { workspacePath, maxTokens: 4000 });
  dashboardPanel.webview.postMessage({ type: 'contextAnalysis', payload: data });

  if (statusItem) {
    statusItem.text = `CopilotGuard: context reduced ${Math.round((1 - data.compressionRatio) * 100)}%`;
  }
}

export function deactivate() {}

async function requestJson(url: string, body: any): Promise<any> {
  if (typeof fetch === 'function') {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      const message = data?.error ?? data?.message ?? res.statusText ?? 'unknown error';
      throw new Error(message);
    }
    return data;
  }
  return nodePostJson(url, body);
}

function nodePostJson(url: string, body: any): Promise<any> {
  const parsedUrl = new URL(url);
  const payload = JSON.stringify(body);
  const requestFn = parsedUrl.protocol === 'https:' ? httpsRequest : httpRequest;

  return new Promise((resolve, reject) => {
    const req = requestFn(parsedUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'content-length': Buffer.byteLength(payload),
      },
    }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let parsedBody: any;
        try {
          parsedBody = JSON.parse(text);
        } catch {
          parsedBody = text;
        }
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          resolve(parsedBody);
          return;
        }
        const message = typeof parsedBody === 'object' && parsedBody?.error
          ? parsedBody.error
          : typeof parsedBody === 'string'
            ? parsedBody
            : res.statusMessage;
        reject(new Error(`API request failed: ${res.statusCode} ${message}`));
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function getWebviewContent() {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
  <title>CopilotGuard</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 16px; color: #111; background: #f4f6f8; }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
    h1 { margin: 0; font-size: 1.5rem; }
    .grid { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(280px, 1fr); gap: 16px; }
    .panel { background: #fff; border: 1px solid #d7dce0; border-radius: 12px; padding: 16px; box-shadow: 0 1px 4px rgba(15,23,42,.08); }
    .panel h2 { margin-top: 0; font-size: 1.15rem; }
    label { display: block; margin-bottom: 8px; font-weight: 600; }
    textarea { width: 100%; min-height: 180px; border: 1px solid #c5cbd3; border-radius: 8px; padding: 10px; font-family: inherit; font-size: 0.95rem; resize: vertical; }
    .actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
    button { border: none; border-radius: 8px; padding: 10px 14px; cursor: pointer; font-weight: 600; transition: transform 0.12s ease; }
    button:hover { transform: translateY(-1px); }
    .primary { background: #0066cc; color: #fff; }
    .secondary { background: #e4e8ed; color: #1f2937; }
    .result { margin-top: 16px; border-radius: 10px; border: 1px solid #e1e6eb; padding: 14px; background: #fcfdff; }
    .result h3 { margin-top: 0; }
    .metric { margin: 8px 0; }
    .metric strong { display: inline-block; min-width: 110px; }
    .info-box { background: #eef5ff; border: 1px solid #cfe0ff; padding: 12px; border-radius: 8px; margin-top: 12px; }
    .status { margin-top: 12px; font-size: 0.92rem; color: #334155; }
    pre { white-space: pre-wrap; word-break: break-word; background: #f5f7fa; border-radius: 8px; padding: 12px; overflow-x: auto; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>CopilotGuard Dashboard</h1>
      <p style="margin: 4px 0 0; color:#475569;">Analyze prompts and workspace context in one place.</p>
    </div>
  </div>

  <div class="grid">
    <div class="panel">
      <h2>Prompt Analyzer</h2>
      <label for="promptText">Enter or paste your AI prompt</label>
      <textarea id="promptText" placeholder="Paste your prompt here..."></textarea>
      <div class="actions">
        <button class="primary" id="analyzePromptButton">Analyze Prompt</button>
        <button class="secondary" id="analyzeContextButton">Analyze Context</button>
      </div>
      <div class="info-box">
        <p><strong>Tip:</strong> Use a clear goal, code references, and expected output examples for the best prompt score.</p>
      </div>
      <div class="status" id="localStatus">Ready to analyze.</div>
    </div>

    <div class="panel">
      <div class="result" id="promptResult">
        <h3>Prompt Intelligence</h3>
        <p>Run prompt analysis to see intent, token savings, and suggestions.</p>
      </div>
      <div class="result" id="contextResult">
        <h3>Context Intelligence</h3>
        <p>Run workspace analysis to estimate relevant files and context reduction.</p>
      </div>
    </div>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    const promptText = document.getElementById('promptText');
    const analyzePromptButton = document.getElementById('analyzePromptButton');
    const analyzeContextButton = document.getElementById('analyzeContextButton');
    const promptResult = document.getElementById('promptResult');
    const contextResult = document.getElementById('contextResult');
    const localStatus = document.getElementById('localStatus');

    analyzePromptButton.addEventListener('click', () => {
      vscode.postMessage({ type: 'analyzePrompt', prompt: promptText.value });
      localStatus.textContent = 'Analyzing prompt...';
      localStatus.style.color = '#334155';
    });

    analyzeContextButton.addEventListener('click', () => {
      vscode.postMessage({ type: 'analyzeContext' });
      localStatus.textContent = 'Analyzing workspace context...';
      localStatus.style.color = '#334155';
    });

    window.addEventListener('message', event => {
      const message = event.data;
      if (message.type === 'promptAnalysis') renderPrompt(message.payload);
      if (message.type === 'contextAnalysis') renderContext(message.payload);
      if (message.type === 'error') showError(message.payload);
      if (message.type === 'focusPrompt') promptText.focus();
      if (message.type === 'focusContext') analyzeContextButton.focus();
    });

    function renderPrompt(data) {
      promptResult.innerHTML =
        '<h3>Prompt Intelligence</h3>' +
        '<div class="metric"><strong>Intent:</strong> ' + escapeHtml(data.intent) + '</div>' +
        '<div class="metric"><strong>Score:</strong> ' + data.score + '</div>' +
        '<div class="metric"><strong>Tokens:</strong> ' + data.tokens_before + ' → ' + data.tokens_after + '</div>' +
        '<div class="metric"><strong>Savings:</strong> ' + Math.max(0, data.tokens_before - data.tokens_after) + ' tokens</div>' +
        '<p><strong>Optimized prompt:</strong></p>' +
        '<pre>' + escapeHtml(data.normalized) + '</pre>';
      localStatus.textContent = 'Prompt analysis complete.';
      localStatus.style.color = '#0f766e';
    }

    function renderContext(data) {
      const reduction = Math.round((1 - data.compressionRatio) * 100);
      contextResult.innerHTML =
        '<h3>Context Intelligence</h3>' +
        '<div class="metric"><strong>Files scanned:</strong> ' + data.filesScanned + '</div>' +
        '<div class="metric"><strong>Files selected:</strong> ' + data.filesSelected + '</div>' +
        '<div class="metric"><strong>Context reduction:</strong> ' + reduction + '%</div>' +
        '<p>Recommended files are selected to keep your prompt context concise.</p>';
      localStatus.textContent = 'Context analysis complete.';
      localStatus.style.color = '#0f766e';
    }

    function showError(message) {
      localStatus.textContent = 'Error: ' + message;
      localStatus.style.color = '#b91c1c';
    }

    function escapeHtml(value) {
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  </script>
</body>
</html>`;
}
