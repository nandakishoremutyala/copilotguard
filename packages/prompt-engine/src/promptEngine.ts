import { PromptAnalysis, Intent } from '@copilotguard/shared-types';
import _ from 'lodash';

function normalize(prompt: string): string {
  const polite = /\b(please|pls|can you|could you|would you)\b/gi;
  let s = prompt.trim();
  s = s.replace(polite, '');
  s = s.replace(/[\s\n]+/g, ' ');
  s = s.toLowerCase();

  // Simple phrasing map
  if (/explain/.test(s)) return 'Explain the provided code.';
  if (/test/.test(s)) return 'Generate unit tests for the provided code.';
  if (/refactor/.test(s) || /clean up/.test(s)) return 'Refactor the provided code for readability and performance.';
  if (/debug|fix|bug/.test(s)) return 'Find and fix bugs in the provided code.';
  if (/optimi/.test(s) || /performan/.test(s)) return 'Optimize the provided code for performance.';
  if (/document|docs|comment/.test(s)) return 'Write documentation and comments for the provided code.';

  // Default
  return _.capitalize(s);
}

function detectIntent(normalized: string): Intent {
  if (/refactor/i.test(normalized)) return 'Refactor';
  if (/fix|bug|debug/i.test(normalized)) return 'Debug';
  if (/explain/i.test(normalized)) return 'Explain';
  if (/test/i.test(normalized)) return 'Generate Tests';
  if (/review/i.test(normalized)) return 'Code Review';
  if (/optimi/i.test(normalized)) return 'Optimize';
  if (/document|comment|doc/i.test(normalized)) return 'Documentation';
  return 'Unknown';
}

function compress(prompt: string): string {
  // Remove stopwords and extra fluff
  const stopwords = new Set(['please', 'pls', 'can', 'you', 'help', 'me', 'the', 'this', 'that', 'a', 'an', 'and', 'to', 'for']);
  return prompt
    .split(/\s+/)
    .filter((w) => !stopwords.has(w.toLowerCase()))
    .join(' ')
    .trim();
}

function scoreMetrics(normalized: string): { clarity: number; specificity: number; actionability: number } {
  const clarity = Math.min(100, Math.round((normalized.length / 100) * 80) + 20);
  const specificity = /\b(function|class|file|optimi|refactor|bug|test)\b/i.test(normalized) ? 80 : 40;
  const actionability = /\b(explain|refactor|generate|write|fix|optimi)\b/i.test(normalized) ? 80 : 40;
  return { clarity, specificity, actionability };
}

function estimateTokens(text: string): number {
  // Rough estimate: tokens ~= words * 1.3
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return Math.max(1, Math.round(words * 1.3));
}

export function analyzePrompt(prompt: string): PromptAnalysis {
  const original = prompt;
  const normalized = normalize(prompt);
  const compressed = compress(normalized);
  const intent = detectIntent(normalized);
  const metrics = scoreMetrics(normalized);
  const score = Math.round((metrics.clarity + metrics.specificity + metrics.actionability) / 3);
  const tokens_before = estimateTokens(original);
  const tokens_after = estimateTokens(compressed);

  return {
    original,
    normalized: compressed,
    intent,
    score,
    metrics,
    tokens_before,
    tokens_after,
  } as PromptAnalysis;
}

export default { analyzePrompt };