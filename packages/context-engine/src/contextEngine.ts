import fs from 'fs';
import path from 'path';
import { ContextAnalysis, ContextFile } from '@copilotguard/shared-types';

const EXCLUDE = ['node_modules', 'dist', 'build', 'coverage', '.git'];
const LANG_MAP: Record<string, string> = {
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript',
  '.js': 'JavaScript',
  '.jsx': 'JavaScript',
  '.py': 'Python',
};

function isExcluded(p: string) {
  return EXCLUDE.some((e) => p.includes(path.sep + e + path.sep) || p.endsWith(path.sep + e));
}

function walk(dir: string): string[] {
  const results: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (isExcluded(full)) continue;
    if (e.isDirectory()) results.push(...walk(full));
    else results.push(full);
  }
  return results;
}

function estimateTokens(text: string): number {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return Math.max(1, Math.round(words * 1.3));
}

export function analyzeContext(workspacePath: string, maxTokens: number): ContextAnalysis {
  const allFiles = walk(workspacePath).filter((f) => Object.keys(LANG_MAP).includes(path.extname(f)));
  const filesScanned = allFiles.length;
  const selected: ContextFile[] = [];
  let totalTokens = 0;

  // Simple relevance: select files with size under 200KB and prioritize by token count ascending
  for (const f of allFiles) {
    try {
      const stat = fs.statSync(f);
      if (stat.size > 200 * 1024) continue; // skip large files
      const content = fs.readFileSync(f, 'utf8');
      const tokens = estimateTokens(content);
      const language = LANG_MAP[path.extname(f)] || 'Text';
      selected.push({ path: path.relative(workspacePath, f), language, size: stat.size, tokens, snippet: content.slice(0, 1000) });
      totalTokens += tokens;
    } catch (e) {
      continue;
    }
  }

  // Sort by tokens ascending
  selected.sort((a, b) => a.tokens - b.tokens);

  const chosen: ContextFile[] = [];
  let chosenTokens = 0;
  for (const f of selected) {
    if (chosenTokens + f.tokens > maxTokens) break;
    chosen.push(f);
    chosenTokens += f.tokens;
  }

  const tokensRemoved = Math.max(0, totalTokens - chosenTokens);
  const compressionRatio = totalTokens === 0 ? 1 : chosenTokens / totalTokens;

  const languages = Array.from(new Set(chosen.map((c) => c.language)));

  return {
    workspacePath,
    languages,
    filesScanned,
    filesSelected: chosen.length,
    tokensRemoved,
    compressionRatio,
    selectedFiles: chosen,
  } as ContextAnalysis;
}

export default { analyzeContext };