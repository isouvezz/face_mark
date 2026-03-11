import type { NormalizedLandmark } from '@face-mark/core';
import { LEFT_EYE_INDICES, RIGHT_EYE_INDICES } from '@face-mark/core';
import { euclideanDistance } from './math.js';

/**
 * Calculate Eye Aspect Ratio for a single eye.
 * EAR = (|p2 - p6| + |p3 - p5|) / (2 * |p1 - p4|)
 *
 * @param landmarks - Full face landmark array
 * @param eyeIndices - 6 landmark indices [p1, p2, p3, p4, p5, p6]
 */
export function calculateEAR(
  landmarks: NormalizedLandmark[],
  eyeIndices: readonly number[],
): number {
  const p1 = landmarks[eyeIndices[0]];
  const p2 = landmarks[eyeIndices[1]];
  const p3 = landmarks[eyeIndices[2]];
  const p4 = landmarks[eyeIndices[3]];
  const p5 = landmarks[eyeIndices[4]];
  const p6 = landmarks[eyeIndices[5]];

  if (!p1 || !p2 || !p3 || !p4 || !p5 || !p6) return 0;

  const vertical1 = euclideanDistance(p2, p6);
  const vertical2 = euclideanDistance(p3, p5);
  const horizontal = euclideanDistance(p1, p4);

  if (horizontal === 0) return 0;

  return (vertical1 + vertical2) / (2 * horizontal);
}

/**
 * Calculate the average EAR across both eyes.
 */
export function calculateAverageEAR(landmarks: NormalizedLandmark[]): number {
  const left = calculateEAR(landmarks, LEFT_EYE_INDICES);
  const right = calculateEAR(landmarks, RIGHT_EYE_INDICES);
  return (left + right) / 2;
}
