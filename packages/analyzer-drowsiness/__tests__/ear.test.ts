import { describe, it, expect } from 'vitest';
import { calculateEAR, calculateAverageEAR } from '../src/ear.js';
import { LEFT_EYE_INDICES, RIGHT_EYE_INDICES } from '@face-mark/core';
import { createOpenEyeLandmarks, createClosedEyeLandmarks } from './helpers.js';

describe('calculateEAR', () => {
  it('returns high EAR (~0.3) for open eyes', () => {
    const landmarks = createOpenEyeLandmarks();
    const ear = calculateEAR(landmarks, LEFT_EYE_INDICES);
    expect(ear).toBeCloseTo(0.3, 1);
    expect(ear).toBeGreaterThan(0.2);
  });

  it('returns low EAR (~0.01) for closed eyes', () => {
    const landmarks = createClosedEyeLandmarks();
    const ear = calculateEAR(landmarks, LEFT_EYE_INDICES);
    expect(ear).toBeLessThan(0.05);
    expect(ear).toBeGreaterThanOrEqual(0);
  });

  it('returns 0 when horizontal distance is 0', () => {
    const landmarks = createOpenEyeLandmarks();
    // Set p1 and p4 to same position
    landmarks[LEFT_EYE_INDICES[0]] = { x: 0.5, y: 0.5, z: 0 };
    landmarks[LEFT_EYE_INDICES[3]] = { x: 0.5, y: 0.5, z: 0 };
    const ear = calculateEAR(landmarks, LEFT_EYE_INDICES);
    expect(ear).toBe(0);
  });
});

describe('calculateAverageEAR', () => {
  it('averages both eyes for open eyes', () => {
    const landmarks = createOpenEyeLandmarks();
    const leftEAR = calculateEAR(landmarks, LEFT_EYE_INDICES);
    const rightEAR = calculateEAR(landmarks, RIGHT_EYE_INDICES);
    const avgEAR = calculateAverageEAR(landmarks);
    expect(avgEAR).toBeCloseTo((leftEAR + rightEAR) / 2, 5);
  });

  it('returns low value for closed eyes', () => {
    const landmarks = createClosedEyeLandmarks();
    const avgEAR = calculateAverageEAR(landmarks);
    expect(avgEAR).toBeLessThan(0.05);
  });
});
