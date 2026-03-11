import type { AudioSnapshot } from './types.js';

/**
 * Estimate syllable rate (syllables per minute) from amplitude envelope.
 *
 * Uses peak counting on the RMS envelope in voiced segments.
 * Each amplitude peak above the local mean approximates one syllable nucleus.
 * This is a rough estimate without STT — suitable for relative comparison.
 */
export function estimateSyllableRate(
  history: AudioSnapshot[],
  windowMs: number,
): number {
  if (history.length < 3) return 0;

  const now = history[history.length - 1].ts;
  const cutoff = now - windowMs;
  const window = history.filter((s) => s.ts >= cutoff && s.isSpeaking);

  if (window.length < 3) return 0;

  // Find peaks in RMS envelope (simple local maximum detection)
  const rmsValues = window.map((s) => s.rms);
  const mean = rmsValues.reduce((a, b) => a + b, 0) / rmsValues.length;
  const threshold = mean * 1.2; // peak must exceed 120% of mean

  let peaks = 0;
  for (let i = 1; i < rmsValues.length - 1; i++) {
    if (
      rmsValues[i] > threshold &&
      rmsValues[i] > rmsValues[i - 1] &&
      rmsValues[i] >= rmsValues[i + 1]
    ) {
      peaks++;
    }
  }

  // Calculate speaking duration in the window
  const speakingDurationMs =
    window.length > 1
      ? window[window.length - 1].ts - window[0].ts
      : 0;

  if (speakingDurationMs < 1000) return 0;

  // Convert peaks to syllables per minute
  return Math.round((peaks / speakingDurationMs) * 60_000);
}
