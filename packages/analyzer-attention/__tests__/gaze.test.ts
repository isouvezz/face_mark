import { describe, it, expect } from 'vitest';
import { estimateGazeDirection } from '../src/gaze.js';
import { createMockBlendshapes } from './helpers.js';

describe('estimateGazeDirection', () => {
  it('returns near zero horizontal/vertical with centered gaze (all zeros)', () => {
    const blendshapes = createMockBlendshapes();
    const gaze = estimateGazeDirection(blendshapes);

    expect(gaze.horizontal).toBeCloseTo(0, 5);
    expect(gaze.vertical).toBeCloseTo(0, 5);
  });

  it('returns negative horizontal for look-left blendshapes', () => {
    // Looking left: eyeLookOutLeft + eyeLookInRight
    const blendshapes = createMockBlendshapes({
      eyeLookOutLeft: 0.8,
      eyeLookInRight: 0.8,
    });
    const gaze = estimateGazeDirection(blendshapes);

    // lookLeft = (0.8 + 0.8) / 2 = 0.8
    // lookRight = 0
    // horizontal = 0 - 0.8 = -0.8
    expect(gaze.horizontal).toBeLessThan(0);
    expect(gaze.horizontal).toBeCloseTo(-0.8, 2);
  });

  it('returns positive horizontal for look-right blendshapes', () => {
    const blendshapes = createMockBlendshapes({
      eyeLookOutRight: 0.6,
      eyeLookInLeft: 0.6,
    });
    const gaze = estimateGazeDirection(blendshapes);

    expect(gaze.horizontal).toBeGreaterThan(0);
    expect(gaze.horizontal).toBeCloseTo(0.6, 2);
  });

  it('returns positive vertical for look-up blendshapes', () => {
    const blendshapes = createMockBlendshapes({
      eyeLookUpLeft: 0.7,
      eyeLookUpRight: 0.7,
    });
    const gaze = estimateGazeDirection(blendshapes);

    expect(gaze.vertical).toBeGreaterThan(0);
    expect(gaze.vertical).toBeCloseTo(0.7, 2);
  });

  it('clamps values to [-1, 1]', () => {
    // Extreme values that would sum beyond 1
    const blendshapes = createMockBlendshapes({
      eyeLookOutRight: 1.0,
      eyeLookInLeft: 1.0,
    });
    const gaze = estimateGazeDirection(blendshapes);
    expect(gaze.horizontal).toBeLessThanOrEqual(1);
    expect(gaze.horizontal).toBeGreaterThanOrEqual(-1);
  });
});
