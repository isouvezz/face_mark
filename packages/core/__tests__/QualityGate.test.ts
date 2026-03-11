import { describe, it, expect } from 'vitest';
import { QualityGate } from '../src/QualityGate.js';
import { RingBuffer } from '../src/RingBuffer.js';
import type { FrameFeatures } from '../src/types.js';
import {
  createMockFrameFeatures,
  createMockLandmarks,
  createEmptyFrameFeatures,
} from './fixtures.js';

function emptyHistory() {
  return new RingBuffer<FrameFeatures>(10);
}

describe('QualityGate', () => {
  it('no face: returns valid=false, faceDetected=false', () => {
    const qg = new QualityGate();
    const features = createEmptyFrameFeatures();
    const result = qg.analyze(features, emptyHistory());

    expect(result.valid).toBe(false);
    expect(result.faceDetected).toBe(false);
    expect(result.frontalScore).toBe(0);
    expect(result.confidence).toBe(0);
  });

  it('frontal face: returns high frontalScore and valid=true', () => {
    const qg = new QualityGate();
    // Default mock landmarks are perfectly frontal and symmetric
    const features = createMockFrameFeatures();
    const result = qg.analyze(features, emptyHistory());

    expect(result.faceDetected).toBe(true);
    expect(result.frontalScore).toBeGreaterThan(0.5);
    expect(result.valid).toBe(true);
  });

  it('turned face: returns low frontalScore', () => {
    const qg = new QualityGate();
    const landmarks = createMockLandmarks();

    // Shift nose far to the right to simulate a turned head
    // HEAD_POSE_INDICES.noseTip = 1
    landmarks[1] = { x: 0.8, y: 0.5, z: 0, visibility: 1.0 };

    const features = createMockFrameFeatures({ landmarks: [landmarks] });
    const result = qg.analyze(features, emptyHistory());

    expect(result.faceDetected).toBe(true);
    expect(result.frontalScore).toBeLessThanOrEqual(0.4);
  });

  it('with transform matrix: uses matrix for frontal calculation', () => {
    const qg = new QualityGate();

    // Identity matrix (perfectly frontal): trace = 3
    const identityMatrix = new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ]);

    const features = createMockFrameFeatures({
      transformMatrix: identityMatrix,
    });
    const result = qg.analyze(features, emptyHistory());

    expect(result.faceDetected).toBe(true);
    // Identity matrix: trace=3, cosAngle=(3-1)/2=1, frontalScore=(1+1)/2=1.0
    expect(result.frontalScore).toBe(1.0);

    // Rotated matrix: low diagonal values
    const rotatedMatrix = new Float32Array([
      0, -1, 0, 0,
      1, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 0, 1,
    ]);

    const rotatedFeatures = createMockFrameFeatures({
      transformMatrix: rotatedMatrix,
    });
    const rotatedResult = qg.analyze(rotatedFeatures, emptyHistory());

    expect(rotatedResult.frontalScore).toBeLessThan(0.5);
  });

  it('name and version are set', () => {
    const qg = new QualityGate();
    expect(qg.name).toBe('quality');
    expect(qg.version).toBe('1.0.0');
  });
});
