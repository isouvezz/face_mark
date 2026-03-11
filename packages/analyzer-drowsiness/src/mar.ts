import type { NormalizedLandmark } from '@face-mark/core';
import { MOUTH_INDICES, MAR_YAWN_THRESHOLD } from '@face-mark/core';
import { euclideanDistance } from './math.js';

/**
 * Calculate Mouth Aspect Ratio.
 * MAR = vertical distance (upper-lower) / horizontal distance (left-right)
 */
export function calculateMAR(landmarks: NormalizedLandmark[]): number {
  const upper = landmarks[MOUTH_INDICES.upper];
  const lower = landmarks[MOUTH_INDICES.lower];
  const left = landmarks[MOUTH_INDICES.left];
  const right = landmarks[MOUTH_INDICES.right];

  if (!upper || !lower || !left || !right) return 0;

  const vertical = euclideanDistance(upper, lower);
  const horizontal = euclideanDistance(left, right);

  if (horizontal === 0) return 0;

  return vertical / horizontal;
}

/**
 * Determine if the current MAR indicates yawning.
 */
export function isYawning(mar: number, threshold: number = MAR_YAWN_THRESHOLD): boolean {
  return mar > threshold;
}
