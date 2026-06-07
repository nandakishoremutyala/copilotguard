export type Intent =
  | 'Refactor'
  | 'Debug'
  | 'Explain'
  | 'Generate Tests'
  | 'Code Review'
  | 'Optimize'
  | 'Documentation'
  | 'Unknown';

export interface PromptAnalysis {
  original: string;
  normalized: string;
  intent: Intent;
  score: number; // 0-100
  metrics: {
    clarity: number;
    specificity: number;
    actionability: number;
  };
  tokens_before: number;
  tokens_after: number;
}

export interface ContextFile {
  path: string;
  language: string;
  size: number;
  tokens: number;
  snippet: string;
}

export interface ContextAnalysis {
  workspacePath: string;
  languages: string[];
  filesScanned: number;
  filesSelected: number;
  tokensRemoved: number;
  compressionRatio: number;
  selectedFiles: ContextFile[];
}
