import { describe, it, expect } from 'vitest';
import { calculateDrowsinessScore } from '../src/score.js';
import { DROWSINESS_WEIGHTS } from '@face-mark/core';
import type { DrowsinessMetrics } from '../src/types.js';

describe('calculateDrowsinessScore', () => {
  it('returns 0 with all zero metrics', () => {
    const metrics: DrowsinessMetrics = {
      perclos: 0,
      blinkDurationDelta: 0,
      blinkFrequencyDelta: 0,
      yawnFrequency: 0,
      headNodFrequency: 0,
    };
    expect(calculateDrowsinessScore(metrics)).toBe(0);
  });

  it('returns ~35 with high PERCLOS only (perclos=0.3)', () => {
    const metrics: DrowsinessMetrics = {
      perclos: 0.3, // at normalization ceiling -> normalized to 1.0
      blinkDurationDelta: 0,
      blinkFrequencyDelta: 0,
      yawnFrequency: 0,
      headNodFrequency: 0,
    };
    const score = calculateDrowsinessScore(metrics);
    // 1.0 * 35 = 35
    expect(score).toBeCloseTo(35, 0);
  });

  it('returns 100 with all metrics at maximum', () => {
    const metrics: DrowsinessMetrics = {
      perclos: 0.3,              // normalized to 1.0
      blinkDurationDelta: 200,   // normalized to 1.0
      blinkFrequencyDelta: 10,   // normalized to 1.0
      yawnFrequency: 3,          // normalized to 1.0
      headNodFrequency: 5,       // normalized to 1.0
    };
    const score = calculateDrowsinessScore(metrics);
    expect(score).toBe(100);
  });

  it('clamps negative blink duration delta to 0', () => {
    const metrics: DrowsinessMetrics = {
      perclos: 0,
      blinkDurationDelta: -50, // negative delta should not reduce score
      blinkFrequencyDelta: 0,
      yawnFrequency: 0,
      headNodFrequency: 0,
    };
    expect(calculateDrowsinessScore(metrics)).toBe(0);
  });
});

describe('DROWSINESS_WEIGHTS', () => {
  it('weights sum to 100', () => {
    const total =
      DROWSINESS_WEIGHTS.perclos +
      DROWSINESS_WEIGHTS.blinkDuration +
      DROWSINESS_WEIGHTS.blinkFrequency +
      DROWSINESS_WEIGHTS.yawnFrequency +
      DROWSINESS_WEIGHTS.headNodFrequency;
    expect(total).toBe(100);
  });
});
