import type { NormalizedLandmark, BlendshapeEntry, FrameFeatures } from '@face-mark/core';
import { LEFT_EYE_INDICES, RIGHT_EYE_INDICES, MOUTH_INDICES, HEAD_POSE_INDICES } from '@face-mark/core';

/**
 * Create a 478-point landmark array with all points at (0.5, 0.5, 0).
 * Specific landmarks can be overridden via the overrides map.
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
 * Create landmarks simulating open eyes.
 * Sets the 6 eye landmarks for both eyes so that the vertical distances
 * are large relative to the horizontal distance, producing a high EAR (~0.3).
 */
export function createOpenEyeLandmarks(): NormalizedLandmark[] {
  // EAR = (|p2-p6| + |p3-p5|) / (2 * |p1-p4|)
  // For high EAR: large vertical, moderate horizontal
  const overrides: Record<number, Partial<NormalizedLandmark>> = {};

  // Left eye: indices [33, 160, 158, 133, 153, 144]
  // p1=33 (left corner), p4=133 (right corner) -> horizontal
  // p2=160 (upper1), p6=144 (lower1) -> vertical1
  // p3=158 (upper2), p5=153 (lower2) -> vertical2
  overrides[LEFT_EYE_INDICES[0]] = { x: 0.3, y: 0.5, z: 0 };   // p1
  overrides[LEFT_EYE_INDICES[1]] = { x: 0.35, y: 0.47, z: 0 };  // p2 (upper)
  overrides[LEFT_EYE_INDICES[2]] = { x: 0.4, y: 0.47, z: 0 };   // p3 (upper)
  overrides[LEFT_EYE_INDICES[3]] = { x: 0.5, y: 0.5, z: 0 };    // p4
  overrides[LEFT_EYE_INDICES[4]] = { x: 0.4, y: 0.53, z: 0 };   // p5 (lower)
  overrides[LEFT_EYE_INDICES[5]] = { x: 0.35, y: 0.53, z: 0 };  // p6 (lower)
  // horizontal = |p1-p4| = 0.2, vertical1 = |p2-p6| = 0.06, vertical2 = |p3-p5| = 0.06
  // EAR = (0.06 + 0.06) / (2 * 0.2) = 0.12 / 0.4 = 0.3

  // Right eye: indices [362, 385, 387, 263, 373, 380]
  overrides[RIGHT_EYE_INDICES[0]] = { x: 0.6, y: 0.5, z: 0 };
  overrides[RIGHT_EYE_INDICES[1]] = { x: 0.65, y: 0.47, z: 0 };
  overrides[RIGHT_EYE_INDICES[2]] = { x: 0.7, y: 0.47, z: 0 };
  overrides[RIGHT_EYE_INDICES[3]] = { x: 0.8, y: 0.5, z: 0 };
  overrides[RIGHT_EYE_INDICES[4]] = { x: 0.7, y: 0.53, z: 0 };
  overrides[RIGHT_EYE_INDICES[5]] = { x: 0.65, y: 0.53, z: 0 };

  return createMockLandmarks(overrides);
}

/**
 * Create landmarks simulating closed eyes.
 * Vertical distances are very small, producing a low EAR (~0.05).
 */
export function createClosedEyeLandmarks(): NormalizedLandmark[] {
  const overrides: Record<number, Partial<NormalizedLandmark>> = {};

  // Left eye - nearly closed: vertical ~0.01
  overrides[LEFT_EYE_INDICES[0]] = { x: 0.3, y: 0.5, z: 0 };
  overrides[LEFT_EYE_INDICES[1]] = { x: 0.35, y: 0.499, z: 0 };
  overrides[LEFT_EYE_INDICES[2]] = { x: 0.4, y: 0.499, z: 0 };
  overrides[LEFT_EYE_INDICES[3]] = { x: 0.5, y: 0.5, z: 0 };
  overrides[LEFT_EYE_INDICES[4]] = { x: 0.4, y: 0.501, z: 0 };
  overrides[LEFT_EYE_INDICES[5]] = { x: 0.35, y: 0.501, z: 0 };
  // horizontal = 0.2, vertical1 = 0.002, vertical2 = 0.002
  // EAR = (0.002 + 0.002) / (2 * 0.2) = 0.004 / 0.4 = 0.01

  // Right eye - nearly closed
  overrides[RIGHT_EYE_INDICES[0]] = { x: 0.6, y: 0.5, z: 0 };
  overrides[RIGHT_EYE_INDICES[1]] = { x: 0.65, y: 0.499, z: 0 };
  overrides[RIGHT_EYE_INDICES[2]] = { x: 0.7, y: 0.499, z: 0 };
  overrides[RIGHT_EYE_INDICES[3]] = { x: 0.8, y: 0.5, z: 0 };
  overrides[RIGHT_EYE_INDICES[4]] = { x: 0.7, y: 0.501, z: 0 };
  overrides[RIGHT_EYE_INDICES[5]] = { x: 0.65, y: 0.501, z: 0 };

  return createMockLandmarks(overrides);
}

/**
 * Create landmarks for a closed mouth (low MAR).
 */
export function createClosedMouthLandmarks(): NormalizedLandmark[] {
  const overrides: Record<number, Partial<NormalizedLandmark>> = {};
  // Horizontal distance large, vertical distance tiny
  overrides[MOUTH_INDICES.upper] = { x: 0.5, y: 0.60, z: 0 };
  overrides[MOUTH_INDICES.lower] = { x: 0.5, y: 0.605, z: 0 };
  overrides[MOUTH_INDICES.left] = { x: 0.4, y: 0.60, z: 0 };
  overrides[MOUTH_INDICES.right] = { x: 0.6, y: 0.60, z: 0 };
  // MAR = 0.005 / 0.2 = 0.025
  return createMockLandmarks(overrides);
}

/**
 * Create landmarks for a wide open mouth (high MAR, simulating yawn).
 */
export function createYawnLandmarks(): NormalizedLandmark[] {
  const overrides: Record<number, Partial<NormalizedLandmark>> = {};
  // Vertical distance is larger than horizontal
  overrides[MOUTH_INDICES.upper] = { x: 0.5, y: 0.55, z: 0 };
  overrides[MOUTH_INDICES.lower] = { x: 0.5, y: 0.70, z: 0 };
  overrides[MOUTH_INDICES.left] = { x: 0.4, y: 0.60, z: 0 };
  overrides[MOUTH_INDICES.right] = { x: 0.6, y: 0.60, z: 0 };
  // MAR = 0.15 / 0.2 = 0.75
  return createMockLandmarks(overrides);
}

/**
 * Create a centered face landmark set for head pose estimation.
 * Nose at center, ears symmetric, forehead and chin symmetric vertically.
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
 * Create a mock BlendshapeEntry array with 52 entries, all scored 0.
 * Overrides allow setting specific blendshape values.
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
