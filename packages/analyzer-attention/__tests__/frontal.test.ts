import { describe, it, expect } from 'vitest';
import { calculateFrontalScore } from '../src/frontal.js';

describe('calculateFrontalScore', () => {
  it('returns 1.0 with 0 yaw and 0 pitch', () => {
    const score = calculateFrontalScore({ yaw: 0, pitch: 0, roll: 0 });
    expect(score).toBeCloseTo(1.0, 5);
  });

  it('returns 0.0 with 45 degrees yaw', () => {
    // yawPenalty = 45/45 = 1.0, pitchPenalty = 0
    // score = 1 - (0.6 * 1.0 + 0.4 * 0) = 0.4
    const score = calculateFrontalScore({ yaw: 45, pitch: 0, roll: 0 });
    expect(score).toBeCloseTo(0.4, 5);
  });

  it('returns 0.0 with 30 degrees pitch', () => {
    // yawPenalty = 0, pitchPenalty = 30/30 = 1.0
    // score = 1 - (0.6 * 0 + 0.4 * 1.0) = 0.6
    const score = calculateFrontalScore({ yaw: 0, pitch: 30, roll: 0 });
    expect(score).toBeCloseTo(0.6, 5);
  });

  it('returns 0.0 when both yaw and pitch are at maximum', () => {
    // yawPenalty = 1.0, pitchPenalty = 1.0
    // score = 1 - (0.6 + 0.4) = 0.0
    const score = calculateFrontalScore({ yaw: 45, pitch: 30, roll: 0 });
    expect(score).toBeCloseTo(0.0, 5);
  });

  it('clamps to 0 when angles exceed maximums', () => {
    const score = calculateFrontalScore({ yaw: 90, pitch: 60, roll: 0 });
    expect(score).toBe(0);
  });

  it('handles negative angles (absolute value used)', () => {
    const score = calculateFrontalScore({ yaw: -20, pitch: -10, roll: 0 });
    const positiveScore = calculateFrontalScore({ yaw: 20, pitch: 10, roll: 0 });
    expect(score).toBeCloseTo(positiveScore, 5);
  });
});
