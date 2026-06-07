import { describe, it, expect } from 'vitest';
import { analyzePrompt } from '../src/promptEngine';

describe('Prompt Engine', () => {
  it('normalizes and detects intent', () => {
    const res = analyzePrompt('can you please help me refactor this function?');
    expect(res.intent).toBe('Refactor');
    expect(res.tokens_before).toBeGreaterThanOrEqual(res.tokens_after);
    expect(res.score).toBeGreaterThanOrEqual(0);
  });
});
