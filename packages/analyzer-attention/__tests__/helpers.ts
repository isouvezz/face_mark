import type { NormalizedLandmark, BlendshapeEntry, FrameFeatures } from '@face-mark/core';
import { HEAD_POSE_INDICES } from '@face-mark/core';

/**
 * Create a 478-point landmark array with all points at (0.5, 0.5, 0).
 */
export function createMockLandmarks(
  overrides: Record<number, Partial<NormalizedLandmark>> = {},
): NormalizedLandmark[] {
  const landmarks: NormalizedLandmark[] = Array.from({ length: 478 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
  }));

  for (const [index, partial] of Object.entries(overrides)) {
    const i = Number(index);
    landmarks[i] = { ...landmarks[i], ...partial };
  }

  return landmarks;
}

/**
 * Create a centered face for head pose estimation (near-zero yaw/pitch/roll).
 */
export function createCenteredFaceLandmarks(): NormalizedLandmark[] {
  const overrides: Record<number, Partial<NormalizedLandmark>> = {};
  overrides[HEAD_POSE_INDICES.noseTip] = { x: 0.5, y: 0.5, z: 0 };
  overrides[HEAD_POSE_INDICES.forehead] = { x: 0.5, y: 0.35, z: 0 };
  overrides[HEAD_POSE_INDICES.chin] = { x: 0.5, y: 0.65, z: 0 };
  overrides[HEAD_POSE_INDICES.leftEarTragion] = { x: 0.35, y: 0.5, z: 0 };
  overrides[HEAD_POSE_INDICES.rightEarTragion] = { x: 0.65, y: 0.5, z: 0 };
  return createMockLandmarks(overrides);
}

/**
 * Create a mock BlendshapeEntry array with 52 entries.
 */
export function createMockBlendshapes(
  overrides: Record<string, number> = {},
): BlendshapeEntry[] {
  const names = [
    '_neutral', 'browDownLeft', 'browDownRight', 'browInnerUp',
    'browOuterUpLeft', 'browOuterUpRight', 'cheekPuff', 'cheekSquintLeft',
    'cheekSquintRight', 'eyeBlinkLeft', 'eyeBlinkRight', 'eyeLookDownLeft',
    'eyeLookDownRight', 'eyeLookInLeft', 'eyeLookInRight', 'eyeLookOutLeft',
    'eyeLookOutRight', 'eyeLookUpLeft', 'eyeLookUpRight', 'eyeSquintLeft',
    'eyeSquintRight', 'eyeWideLeft', 'eyeWideRight', 'jawForward',
    'jawLeft', 'jawOpen', 'jawRight', 'mouthClose',
    'mouthDimpleLeft', 'mouthDimpleRight', 'mouthFrownLeft', 'mouthFrownRight',
    'mouthFunnel', 'mouthLeft', 'mouthLowerDownLeft', 'mouthLowerDownRight',
    'mouthPressLeft', 'mouthPressRight', 'mouthPucker', 'mouthRight',
    'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper',
    'mouthSmileLeft', 'mouthSmileRight', 'mouthStretchLeft', 'mouthStretchRight',
    'mouthUpperUpLeft', 'mouthUpperUpRight', 'noseSneerLeft', 'noseSneerRight',
  ];

  return names.map((name) => ({
    categoryName: name,
    score: overrides[name] ?? 0,
  }));
}

/**
 * Create a 4x4 identity matrix as Float32Array (row-major).
 */
export function createIdentityMatrix(): Float32Array {
  return new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
}

/**
 * Create a mock FrameFeatures object.
 */
export function createMockFrameFeatures(
  overrides: Partial<FrameFeatures> = {},
): FrameFeatures {
  return {
    ts: 0,
    landmarks: [],
    ...overrides,
  };
}
