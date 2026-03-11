import { describe, it, expect } from 'vitest';
import { calculateExpressionVariance, standardDeviation } from '../src/variance.js';
import type { ExpressionFeatures } from '../src/features.js';

function makeFeatures(overrides: Partial<ExpressionFeatures> = {}): ExpressionFeatures {
  return {
    smile: 0,
    browTension: 0,
    mouthOpen: 0,
    jawClench: 0,
    eyeWide: 0,
    lipPurse: 0,
    ...overrides,
  };
}

describe('standardDeviation', () => {
  it('returns 0 for uniform values', () => {
    expect(standardDeviation([5, 5, 5, 5])).toBe(0);
  });

  it('returns 0 for empty array', () => {
    expect(standardDeviation([])).toBe(0);
  });

  it('returns 0 for single element', () => {
    expect(standardDeviation([42])).toBe(0);
  });

  it('computes correct standard deviation', () => {
    // [1, 2, 3] -> mean=2, variance=(1+0+1)/3=2/3, stddev=sqrt(2/3)
    expect(standardDeviation([1, 2, 3])).toBeCloseTo(Math.sqrt(2 / 3), 5);
  });
});

describe('calculateExpressionVariance', () => {
  it('returns 0 with identical features', () => {
    const history = [
      makeFeatures({ smile: 0.5, browTension: 0.3 }),
      makeFeatures({ smile: 0.5, browTension: 0.3 }),
      makeFeatures({ smile: 0.5, browTension: 0.3 }),
    ];
    expect(calculateExpressionVariance(history)).toBe(0);
  });

  it('returns positive value with varying features', () => {
    const history = [
      makeFeatures({ smile: 0.0, browTension: 0.0, mouthOpen: 0.0 }),
      makeFeatures({ smile: 1.0, browTension: 1.0, mouthOpen: 1.0 }),
    ];
    const variance = calculateExpressionVariance(history);
    expect(variance).toBeGreaterThan(0);
  });

  it('returns 0 for a single entry', () => {
    const history = [makeFeatures({ smile: 0.5 })];
    expect(calculateExpressionVariance(history)).toBe(0);
  });

  it('returns 0 for empty history', () => {
    expect(calculateExpressionVariance([])).toBe(0);
  });
});
