/**
 * Calculate Root Mean Square (RMS) volume from time-domain audio data.
 * Returns a value between 0 and 1.
 */
export function calculateRMS(buffer: Float32Array): number {
  if (buffer.length === 0) return 0;

  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    sum += buffer[i] * buffer[i];
  }
  return Math.sqrt(sum / buffer.length);
}

/**
 * Calculate volume consistency from a history of RMS values.
 * Returns 0-1 where 1 = perfectly consistent volume.
 * Uses coefficient of variation (CV) inverted.
 */
export function calculateVolumeConsistency(rmsHistory: number[]): number {
  if (rmsHistory.length < 2) return 1;

  // Filter to only voiced segments (rms > 0.01)
  const voiced = rmsHistory.filter((v) => v > 0.01);
  if (voiced.length < 2) return 1;

  const mean = voiced.reduce((a, b) => a + b, 0) / voiced.length;
  if (mean < 0.001) return 1;

  const variance =
    voiced.reduce((sum, v) => sum + (v - mean) ** 2, 0) / voiced.length;
  const stdDev = Math.sqrt(variance);
  const cv = stdDev / mean; // coefficient of variation

  // CV of 0 = perfect consistency (1.0), CV >= 1 = very inconsistent (0.0)
  return Math.max(0, Math.min(1, 1 - cv));
}
