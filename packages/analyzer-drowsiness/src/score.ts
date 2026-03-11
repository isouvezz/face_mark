import { DROWSINESS_WEIGHTS, PERCLOS_NORMALIZATION_MAX } from '@face-mark/core';
import { clamp } from './math.js';
import type { DrowsinessMetrics } from './types.js';

/**
 * Calculate a composite drowsiness score (0-100) from individual metrics.
 *
 * Each metric is normalized to a 0-1 scale, then weighted according
 * to DROWSINESS_WEIGHTS and summed to produce the final score.
 *
 * Weights: perclos 35%, blinkDuration 20%, blinkFrequency 10%,
 *          yawnFrequency 15%, headNodFrequency 20%
 *
 * Sources:
 *   PERCLOS ceiling 0.3: NHTSA P80 standard (>=0.30 = drowsy)
 *   Blink freq weight lowered: marginal change in drowsiness (VTI research)
 *   Head nod weight raised: clear drowsiness indicator
 */
export function calculateDrowsinessScore(metrics: DrowsinessMetrics): number {
  // Normalize each metric to 0-1 range

  // PERCLOS: normalize to 0-1 with ceiling at PERCLOS_NORMALIZATION_MAX (0.3)
  // NHTSA: >=0.15 fatigued, >=0.30 drowsy. At 0.3, score component is maxed out.
  const perclosNorm = clamp(metrics.perclos / PERCLOS_NORMALIZATION_MAX, 0, 1);

  // Blink duration delta: longer blinks indicate drowsiness
  // Normalize: 0ms delta = 0, >=200ms delta = 1
  const blinkDurNorm = clamp(Math.max(0, metrics.blinkDurationDelta) / 200, 0, 1);

  // Blink frequency delta: deviation from baseline (either direction)
  // Normalize: 0 deviation = 0, >=10 blinks/min deviation = 1
  const blinkFreqNorm = clamp(Math.abs(metrics.blinkFrequencyDelta) / 10, 0, 1);

  // Yawn frequency: 0 yawns/min = 0, >=3 yawns/min = 1
  const yawnNorm = clamp(metrics.yawnFrequency / 3, 0, 1);

  // Head nod frequency: 0 nods/min = 0, >=5 nods/min = 1
  const headNodNorm = clamp(metrics.headNodFrequency / 5, 0, 1);

  const score =
    perclosNorm * DROWSINESS_WEIGHTS.perclos +
    blinkDurNorm * DROWSINESS_WEIGHTS.blinkDuration +
    blinkFreqNorm * DROWSINESS_WEIGHTS.blinkFrequency +
    yawnNorm * DROWSINESS_WEIGHTS.yawnFrequency +
    headNodNorm * DROWSINESS_WEIGHTS.headNodFrequency;

  return clamp(score, 0, 100);
}
