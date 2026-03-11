import { PITCH_MIN_HZ, PITCH_MAX_HZ } from './constants.js';

/**
 * Estimate fundamental frequency (F0) using autocorrelation.
 * Returns pitch in Hz, or 0 if no clear pitch detected (unvoiced segment).
 *
 * Algorithm: simplified autocorrelation with parabolic interpolation.
 * Operates on time-domain Float32Array from AnalyserNode.
 */
export function estimateF0(
  buffer: Float32Array,
  sampleRate: number,
): number {
  const size = buffer.length;

  // Minimum RMS check — skip if too quiet
  let rms = 0;
  for (let i = 0; i < size; i++) {
    rms += buffer[i] * buffer[i];
  }
  rms = Math.sqrt(rms / size);
  if (rms < 0.01) return 0;

  // Lag range from pitch bounds
  const minLag = Math.floor(sampleRate / PITCH_MAX_HZ);
  const maxLag = Math.ceil(sampleRate / PITCH_MIN_HZ);
  const safeMaxLag = Math.min(maxLag, Math.floor(size / 2));

  if (minLag >= safeMaxLag) return 0;

  // Autocorrelation: find the lag with the highest correlation
  let bestCorrelation = -1;
  let bestLag = 0;

  // Normalize by the zero-lag autocorrelation (energy)
  let r0 = 0;
  for (let i = 0; i < size; i++) {
    r0 += buffer[i] * buffer[i];
  }
  if (r0 < 0.0001) return 0;

  for (let lag = minLag; lag <= safeMaxLag; lag++) {
    let correlation = 0;
    for (let i = 0; i < size - lag; i++) {
      correlation += buffer[i] * buffer[i + lag];
    }
    correlation /= r0;

    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestLag = lag;
    }
  }

  // Threshold: if best correlation is weak, it's likely unvoiced
  if (bestCorrelation < 0.3) return 0;

  // Parabolic interpolation for sub-sample accuracy
  const refinedLag = parabolicInterpolate(
    buffer,
    bestLag,
    size,
    r0,
    minLag,
    safeMaxLag,
  );

  if (refinedLag <= 0) return 0;
  const freq = sampleRate / refinedLag;

  // Sanity check
  if (freq < PITCH_MIN_HZ || freq > PITCH_MAX_HZ) return 0;

  return Math.round(freq * 10) / 10;
}

function parabolicInterpolate(
  buffer: Float32Array,
  lag: number,
  size: number,
  r0: number,
  minLag: number,
  maxLag: number,
): number {
  if (lag <= minLag || lag >= maxLag) return lag;

  const corrAt = (l: number): number => {
    let c = 0;
    for (let i = 0; i < size - l; i++) {
      c += buffer[i] * buffer[i + l];
    }
    return c / r0;
  };

  const alpha = corrAt(lag - 1);
  const beta = corrAt(lag);
  const gamma = corrAt(lag + 1);

  const denominator = 2 * (2 * beta - alpha - gamma);
  if (Math.abs(denominator) < 0.0001) return lag;

  const delta = (alpha - gamma) / denominator;
  return lag + delta;
}

/**
 * Calculate pitch variance from a history of pitch values (Hz).
 * Only includes voiced frames (pitchHz > 0).
 * Returns normalized variance (lower = more stable).
 */
export function calculatePitchVariance(pitchHistory: number[]): number {
  const voiced = pitchHistory.filter((p) => p > 0);
  if (voiced.length < 2) return 0;

  const mean = voiced.reduce((a, b) => a + b, 0) / voiced.length;
  if (mean < 1) return 0;

  const variance =
    voiced.reduce((sum, v) => sum + (v - mean) ** 2, 0) / voiced.length;

  // Normalize: variance of 100 Hz² → ~0.5, variance of 400 Hz² → ~1.0
  return Math.min(1, Math.sqrt(variance) / 20);
}
