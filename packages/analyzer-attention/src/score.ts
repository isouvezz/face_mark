import { clamp } from './math.js';

/** Weight for frontal ratio in attention score. */
const FRONTAL_WEIGHT = 0.4;

/** Weight for gaze on-screen ratio in attention score. */
const GAZE_WEIGHT = 0.4;

/** Weight for head stability in attention score. */
const STABILITY_WEIGHT = 0.2;

/**
 * Calculate overall attention score from component metrics.
 *
 * Weights: frontal 40%, gaze on-screen 40%, stability 20%.
 *
 * @param frontalRatio - Ratio of frontal frames (0-1)
 * @param gazeOnscreenRatio - Ratio of on-screen gaze frames (0-1)
 * @param headStability - Head stability score (0-1)
 * @returns Attention score from 0 to 100.
 */
export function calculateAttentionScore(
  frontalRatio: number,
  gazeOnscreenRatio: number,
  headStability: number,
): number {
  const raw =
    FRONTAL_WEIGHT * frontalRatio +
    GAZE_WEIGHT * gazeOnscreenRatio +
    STABILITY_WEIGHT * headStability;

  return clamp(Math.round(raw * 100), 0, 100);
}
