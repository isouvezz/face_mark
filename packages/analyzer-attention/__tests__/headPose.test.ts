import { describe, it, expect } from 'vitest';
import { extractHeadPoseFromMatrix, estimateHeadPoseFromLandmarks } from '../src/headPose.js';
import { createIdentityMatrix, createCenteredFaceLandmarks } from './helpers.js';

describe('extractHeadPoseFromMatrix', () => {
  it('returns yaw/pitch/roll near 0 for identity matrix', () => {
    const matrix = createIdentityMatrix();
    const pose = extractHeadPoseFromMatrix(matrix);

    expect(pose.yaw).toBeCloseTo(0, 5);
    expect(pose.pitch).toBeCloseTo(0, 5);
    expect(pose.roll).toBeCloseTo(0, 5);
  });

  it('detects yaw rotation (rotation around Y axis)', () => {
    // Rotate 30 degrees around Y axis
    const angle = (30 * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // Ry = [cos, 0, sin, 0,  0, 1, 0, 0,  -sin, 0, cos, 0,  0, 0, 0, 1]
    const matrix = new Float32Array([
      cos,  0, sin, 0,
      0,    1,   0, 0,
      -sin, 0, cos, 0,
      0,    0,   0, 1,
    ]);
    const pose = extractHeadPoseFromMatrix(matrix);
    // yaw = asin(-r20) = asin(-(-sin)) = asin(sin) = 30
    expect(pose.yaw).toBeCloseTo(30, 0);
  });
});

describe('estimateHeadPoseFromLandmarks', () => {
  it('returns near zero angles for a centered face', () => {
    const landmarks = createCenteredFaceLandmarks();
    const pose = estimateHeadPoseFromLandmarks(landmarks);

    expect(pose.yaw).toBeCloseTo(0, 0);
    expect(pose.pitch).toBeCloseTo(0, 0);
    expect(pose.roll).toBeCloseTo(0, 0);
  });
});
