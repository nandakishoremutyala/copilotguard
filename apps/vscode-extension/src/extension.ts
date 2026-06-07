import * as vscode from 'vscode';
import path from 'path';
import { request as httpRequest } from 'http';
import { request as httpsRequest } from 'https';

const API_ORIGIN = process.env.COPILOTGUARD_API || 'http://127.0.0.1:5478';

export function activate(context: vscode.ExtensionContext) {
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  status.text = 'CopilotGuard: idle';
  status.show();
  context.subscriptions.push(status);

  const analyzePrompt = vscode.commands.registerCommand('copilotguard.analyzePrompt', async () => {
    const prompt = await vscode.window.showInputBox({ prompt: 'Enter prompt to analyze' });
    if (!prompt) return;
    status.text = 'CopilotGuard: analyzing prompt...';
    try {
      const data = await requestJson(`${API_ORIGIN}/api/prompt/analyze`, { prompt });
      const panel = vscode.window.createWebviewPanel('copilotguard.dashboard', 'CopilotGuard', vscode.ViewColumn.One, { enableScripts: true });
      panel.webview.html = getWebviewContent();
      panel.webview.postMessage({ type: 'promptAnalysis', payload: data });
      status.text = `CopilotGuard: score ${data.score}`;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      vscode.window.showErrorMessage(`CopilotGuard: failed to analyze prompt (${message})`);
      status.text = 'CopilotGuard: error';
    }
  });

  const analyzeContext = vscode.commands.registerCommand('copilotguard.analyzeContext', async () => {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) return vscode.window.showErrorMessage('Open a workspace first');
    const wp = workspaceFolders[0].uri.fsPath;
    status.text = 'CopilotGuard: analyzing context...';
    try {
      const data = await requestJson(`${API_ORIGIN}/api/context/analyze`, { workspacePath: wp, maxTokens: 4000 });
      const panel = vscode.window.createWebviewPanel('copilotguard.dashboard', 'CopilotGuard', vscode.ViewColumn.One, { enableScripts: true });
      panel.webview.html = getWebviewContent();
      panel.webview.postMessage({ type: 'contextAnalysis', payload: data });
      status.text = `CopilotGuard: context ${Math.round((1 - data.compressionRatio) * 100)}% reduced`;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      vscode.window.showErrorMessage(`CopilotGuard: failed to analyze context (${message})`);
      status.text = 'CopilotGuard: error';
    }
  });

  const openDashboard = vscode.commands.registerCommand('copilotguard.openDashboard', () => {
    const panel = vscode.window.createWebviewPanel('copilotguard.dashboard', 'CopilotGuard', vscode.ViewColumn.One, { enableScripts: true });
    panel.webview.html = getWebviewContent();
  });

  context.subscriptions.push(analyzePrompt, analyzeContext, openDashboard);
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
  // Simple HTML that listens for messages
  return `<!doctype html>
  <html>
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
    <title>CopilotGuard</title>
    <style>body{font-family:Segoe UI,Arial;padding:12px} .card{border:1px solid #ddd;padding:12px;margin:8px;border-radius:8px}</style>
  </head>
  <body>
    <h2>CopilotGuard Dashboard</h2>
    <div id="root">Waiting for analysis...</div>
    <script>
      const root = document.getElementById('root');
      window.addEventListener('message', event => {
        const msg = event.data;
        if(msg.type === 'promptAnalysis') renderPrompt(msg.payload);
        if(msg.type === 'contextAnalysis') renderContext(msg.payload);
      });
      function renderPrompt(p){
        root.innerHTML = '<div class="card"><h3>Prompt Intelligence</h3><p><strong>Intent:</strong> ' + p.intent + '</p><p><strong>Score:</strong> ' + p.score + '</p><p><strong>Tokens Before:</strong> ' + p.tokens_before + ' <strong>After:</strong> ' + p.tokens_after + '</p><pre>' + p.normalized + '</pre></div>';
      }
      function renderContext(c){
        root.innerHTML = '<div class="card"><h3>Context Intelligence</h3><p><strong>Files Scanned:</strong> ' + c.filesScanned + '</p><p><strong>Files Selected:</strong> ' + c.filesSelected + '</p><p><strong>Context Reduction %:</strong> ' + Math.round((1 - c.compressionRatio)*100) + '</p></div>';
      }
    </script>
  </body>
  </html>`;
}