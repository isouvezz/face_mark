import { DEFAULT_VAD_THRESHOLD } from './constants.js';

/**
 * Simple energy-based Voice Activity Detection (VAD).
 * Returns true if the RMS energy exceeds the threshold.
 */
export function isVoiceActive(
  rms: number,
  threshold: number = DEFAULT_VAD_THRESHOLD,
): boolean {
  return rms > threshold;
}
