import { describe, it, expect } from 'vitest';
import { analyzeContext } from '../src/contextEngine';
import path from 'path';

describe('Context Engine', () => {
  it('analyzes a small workspace (self)', () => {
    const workspace = path.resolve(__dirname, '..', '..');
    const res = analyzeContext(workspace, 2000);
    expect(res.filesScanned).toBeGreaterThanOrEqual(0);
    expect(res.compressionRatio).toBeGreaterThanOrEqual(0);
  });
});
