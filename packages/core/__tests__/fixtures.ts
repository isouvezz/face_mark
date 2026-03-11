import type { FrameFeatures, NormalizedLandmark } from '../src/types.js';
import {
  LEFT_EYE_INDICES,
  RIGHT_EYE_INDICES,
  HEAD_POSE_INDICES,
} from '../src/constants.js';

/**
 * Create a single NormalizedLandmark.
 */
function lm(x: number, y: number, z: number, visibility = 1.0): NormalizedLandmark {
  return { x, y, z, visibility };
}

/**
 * Generate 478 default landmarks arranged in a realistic frontal face layout.
 * Key indices (eyes, head pose) are placed at meaningful positions;
 * remaining landmarks are filled with a default grid pattern.
 */
function generate478Landmarks(earValue?: number): NormalizedLandmark[] {
  // Start with a grid of landmarks centered around (0.5, 0.5)
  const landmarks: NormalizedLandmark[] = [];
  for (let i = 0; i < 478; i++) {
    // Spread landmarks in a face-like ellipse
    const angle = (i / 478) * Math.PI * 2;
    const rx = 0.15;
    const ry = 0.2;
    const x = 0.5 + rx * Math.cos(angle);
    const y = 0.5 + ry * Math.sin(angle);
    landmarks.push(lm(x, y, 0, 1.0));
  }

  // ---- Head pose landmarks: frontal, symmetric ----
  // noseTip: center
  landmarks[HEAD_POSE_INDICES.noseTip] = lm(0.5, 0.5, 0, 1.0);
  // forehead: top center
  landmarks[HEAD_POSE_INDICES.forehead] = lm(0.5, 0.3, 0, 1.0);
  // chin: bottom center
  landmarks[HEAD_POSE_INDICES.chin] = lm(0.5, 0.7, 0, 1.0);
  // leftEarTragion: left
  landmarks[HEAD_POSE_INDICES.leftEarTragion] = lm(0.3, 0.5, 0, 1.0);
  // rightEarTragion: right
  landmarks[HEAD_POSE_INDICES.rightEarTragion] = lm(0.7, 0.5, 0, 1.0);

  // ---- Eye landmarks for EAR ----
  // EAR = (|p2-p6| + |p3-p5|) / (2 * |p1-p4|)
  // For a target EAR value, set horizontal distance = 0.1, compute vertical distance
  const targetEar = earValue ?? 0.3;
  const hDist = 0.1; // horizontal distance |p1-p4|
  const vDist = targetEar * hDist; // vertical distance for each pair (|p2-p6| = |p3-p5| = vDist)

  // Left eye: p1(left), p2(upper-left), p3(upper-right), p4(right), p5(lower-right), p6(lower-left)
  const leftCenterX = 0.4;
  const leftCenterY = 0.45;
  landmarks[LEFT_EYE_INDICES[0]] = lm(leftCenterX - hDist / 2, leftCenterY, 0, 1.0); // p1
  landmarks[LEFT_EYE_INDICES[1]] = lm(leftCenterX - hDist / 4, leftCenterY - vDist / 2, 0, 1.0); // p2
  landmarks[LEFT_EYE_INDICES[2]] = lm(leftCenterX + hDist / 4, leftCenterY - vDist / 2, 0, 1.0); // p3
  landmarks[LEFT_EYE_INDICES[3]] = lm(leftCenterX + hDist / 2, leftCenterY, 0, 1.0); // p4
  landmarks[LEFT_EYE_INDICES[4]] = lm(leftCenterX + hDist / 4, leftCenterY + vDist / 2, 0, 1.0); // p5
  landmarks[LEFT_EYE_INDICES[5]] = lm(leftCenterX - hDist / 4, leftCenterY + vDist / 2, 0, 1.0); // p6

  // Right eye: same pattern, shifted right
  const rightCenterX = 0.6;
  const rightCenterY = 0.45;
  landmarks[RIGHT_EYE_INDICES[0]] = lm(rightCenterX - hDist / 2, rightCenterY, 0, 1.0);
  landmarks[RIGHT_EYE_INDICES[1]] = lm(rightCenterX - hDist / 4, rightCenterY - vDist / 2, 0, 1.0);
  landmarks[RIGHT_EYE_INDICES[2]] = lm(rightCenterX + hDist / 4, rightCenterY - vDist / 2, 0, 1.0);
  landmarks[RIGHT_EYE_INDICES[3]] = lm(rightCenterX + hDist / 2, rightCenterY, 0, 1.0);
  landmarks[RIGHT_EYE_INDICES[4]] = lm(rightCenterX + hDist / 4, rightCenterY + vDist / 2, 0, 1.0);
  landmarks[RIGHT_EYE_INDICES[5]] = lm(rightCenterX - hDist / 4, rightCenterY + vDist / 2, 0, 1.0);

  return landmarks;
}

/**
 * Create a mock FrameFeatures with a frontal face and 478 landmarks.
 * Override any property via the `overrides` parameter.
 */
export function createMockFrameFeatures(
  overrides?: Partial<FrameFeatures>,
): FrameFeatures {
  const landmarks = generate478Landmarks();
  return {
    ts: 0,
    landmarks: [landmarks],
    ...overrides,
  };
}

/**
 * Create landmarks that produce a specific EAR value.
 * Returns an array of 478 NormalizedLandmarks.
 */
export function createMockLandmarks(earValue = 0.3): NormalizedLandmark[] {
  return generate478Landmarks(earValue);
}

/**
 * Create FrameFeatures with no face detected (empty landmarks array).
 */
export function createEmptyFrameFeatures(ts = 0): FrameFeatures {
  return {
    ts,
    landmarks: [],
  };
}
