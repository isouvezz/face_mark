import { describe, it, expect } from 'vitest';
import { calculateAttentionScore } from '../src/score.js';

describe('calculateAttentionScore', () => {
  it('returns 100 with perfect values (all 1.0)', () => {
    const score = calculateAttentionScore(1.0, 1.0, 1.0);
    expect(score).toBe(100);
  });

  it('returns 0 with all zeros', () => {
    const score = calculateAttentionScore(0, 0, 0);
    expect(score).toBe(0);
  });

  it('returns correct weighted score for mixed inputs', () => {
    // frontal=0.5, gazeOnscreen=0.5, stability=0.5
    // raw = 0.4*0.5 + 0.4*0.5 + 0.2*0.5 = 0.2 + 0.2 + 0.1 = 0.5
    // score = round(0.5 * 100) = 50
    const score = calculateAttentionScore(0.5, 0.5, 0.5);
    expect(score).toBe(50);
  });

  it('weights frontal and gaze equally at 40% each', () => {
    // Only frontal = 1.0: raw = 0.4 * 1.0 = 0.4, score = 40
    const frontalOnly = calculateAttentionScore(1.0, 0, 0);
    expect(frontalOnly).toBe(40);

    // Only gaze = 1.0: raw = 0.4 * 1.0 = 0.4, score = 40
    const gazeOnly = calculateAttentionScore(0, 1.0, 0);
    expect(gazeOnly).toBe(40);
  });

  it('weights stability at 20%', () => {
    // Only stability = 1.0: raw = 0.2 * 1.0 = 0.2, score = 20
    const stabilityOnly = calculateAttentionScore(0, 0, 1.0);
    expect(stabilityOnly).toBe(20);
  });
});
