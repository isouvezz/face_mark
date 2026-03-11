import type { ExpressionFeatures } from './features.js';

/**
 * Compute the standard deviation of an array of numbers.
 * Returns 0 for empty arrays or arrays with a single element.
 * Pure function.
 */
export function standardDeviation(values: number[]): number {
  const n = values.length;
  if (n <= 1) return 0;

  const mean = values.reduce((sum, v) => sum + v, 0) / n;
  const squaredDiffs = values.reduce((sum, v) => sum + (v - mean) ** 2, 0);
  return Math.sqrt(squaredDiffs / n);
}

/** Feature keys used for variance calculation */
const VARIANCE_KEYS: ReadonlyArray<keyof ExpressionFeatures> = [
  'smile',
  'browTension',
  'mouthOpen',
  'jawClench',
  'eyeWide',
] as const;

/**
 * Calculate expression variability over a history of feature snapshots.
 *
 * Computes the standard deviation of each feature across the history window,
 * then returns the average of all standard deviations.
 *
 * Returns 0 when history has fewer than 2 entries.
 * Pure function.
 */
export function calculateExpressionVariance(
  history: ExpressionFeatures[],
): number {
  if (history.length <= 1) return 0;

  let totalStdDev = 0;

  for (const key of VARIANCE_KEYS) {
    const values = history.map((h) => h[key]);
    totalStdDev += standardDeviation(values);
  }

  return totalStdDev / VARIANCE_KEYS.length;
}
