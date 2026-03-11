import { describe, it, expect } from 'vitest';
import { calculateMAR, isYawning } from '../src/mar.js';
import { createClosedMouthLandmarks, createYawnLandmarks } from './helpers.js';

describe('calculateMAR', () => {
  it('returns low MAR for a closed mouth', () => {
    const landmarks = createClosedMouthLandmarks();
    const mar = calculateMAR(landmarks);
    expect(mar).toBeLessThan(0.1);
    expect(mar).toBeGreaterThanOrEqual(0);
  });

  it('returns high MAR for an open mouth (yawn)', () => {
    const landmarks = createYawnLandmarks();
    const mar = calculateMAR(landmarks);
    expect(mar).toBeGreaterThan(0.5);
  });
});

describe('isYawning', () => {
  it('returns true when MAR exceeds default threshold (0.5)', () => {
    expect(isYawning(0.7)).toBe(true);
    expect(isYawning(0.51)).toBe(true);
  });

  it('returns false when MAR is below default threshold', () => {
    expect(isYawning(0.3)).toBe(false);
    expect(isYawning(0.5)).toBe(false); // not strictly greater
  });

  it('respects a custom threshold', () => {
    expect(isYawning(0.4, 0.3)).toBe(true);
    expect(isYawning(0.2, 0.3)).toBe(false);
  });
});
