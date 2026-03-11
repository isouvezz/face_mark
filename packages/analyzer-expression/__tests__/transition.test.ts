import { describe, it, expect } from 'vitest';
import { detectTransition } from '../src/transition.js';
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

describe('detectTransition', () => {
  it('returns false with identical features', () => {
    const a = makeFeatures({ smile: 0.5, browTension: 0.3 });
    const b = makeFeatures({ smile: 0.5, browTension: 0.3 });
    expect(detectTransition(a, b)).toBe(false);
  });

  it('returns true with large change exceeding threshold', () => {
    // Default threshold is 0.3
    // Distance = sqrt(0.8^2) = 0.8 > 0.3
    const current = makeFeatures({ smile: 0.8 });
    const previous = makeFeatures({ smile: 0.0 });
    expect(detectTransition(current, previous)).toBe(true);
  });

  it('returns false with small change below threshold', () => {
    // Distance = sqrt(0.1^2) = 0.1 < 0.3
    const current = makeFeatures({ smile: 0.1 });
    const previous = makeFeatures({ smile: 0.0 });
    expect(detectTransition(current, previous)).toBe(false);
  });

  it('computes Euclidean distance across all feature dimensions', () => {
    // All 6 features change by 0.15 each
    // distance = sqrt(6 * 0.15^2) = sqrt(6 * 0.0225) = sqrt(0.135) ≈ 0.367
    const current = makeFeatures({
      smile: 0.15,
      browTension: 0.15,
      mouthOpen: 0.15,
      jawClench: 0.15,
      eyeWide: 0.15,
      lipPurse: 0.15,
    });
    const previous = makeFeatures();
    expect(detectTransition(current, previous)).toBe(true);
  });

  it('respects a custom threshold', () => {
    const current = makeFeatures({ smile: 0.5 });
    const previous = makeFeatures({ smile: 0.0 });
    // distance = 0.5, threshold = 0.6
    expect(detectTransition(current, previous, 0.6)).toBe(false);
    // distance = 0.5, threshold = 0.4
    expect(detectTransition(current, previous, 0.4)).toBe(true);
  });
});
