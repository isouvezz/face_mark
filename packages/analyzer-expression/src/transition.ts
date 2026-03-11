import { EXPRESSION_TRANSITION_THRESHOLD } from '@face-mark/core';
import type { ExpressionFeatures } from './features.js';

/** Feature keys used for transition distance calculation */
const TRANSITION_KEYS: ReadonlyArray<keyof ExpressionFeatures> = [
  'smile',
  'browTension',
  'mouthOpen',
  'jawClench',
  'eyeWide',
  'lipPurse',
] as const;

/**
 * Detect a sudden expression change between two feature snapshots.
 *
 * Computes the Euclidean distance across all feature dimensions.
 * If the distance exceeds the threshold, a transition is detected.
 *
 * @param current  - Current frame's expression features
 * @param previous - Previous frame's expression features
 * @param threshold - Distance threshold (default: EXPRESSION_TRANSITION_THRESHOLD)
 * @returns true if a transition was detected
 *
 * Pure function.
 */
export function detectTransition(
  current: ExpressionFeatures,
  previous: ExpressionFeatures,
  threshold: number = EXPRESSION_TRANSITION_THRESHOLD,
): boolean {
  let sumSquared = 0;

  for (const key of TRANSITION_KEYS) {
    const diff = current[key] - previous[key];
    sumSquared += diff * diff;
  }

  const distance = Math.sqrt(sumSquared);
  return distance > threshold;
}
