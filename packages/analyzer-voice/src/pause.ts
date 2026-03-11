import { DEFAULT_PAUSE_THRESHOLD_MS } from './constants.js';

/**
 * Tracks silence/pause durations during a speaking session.
 */
export class PauseDetector {
  private readonly thresholdMs: number;
  private silenceStartTs: number | null = null;
  private longPauses: number[] = []; // timestamps of long pauses

  constructor(thresholdMs: number = DEFAULT_PAUSE_THRESHOLD_MS) {
    this.thresholdMs = thresholdMs;
  }

  /**
   * Update with current speaking state.
   * @returns current silence duration in ms (0 if speaking)
   */
  update(isSpeaking: boolean, ts: number): number {
    if (isSpeaking) {
      // If we were in silence, check if it was a long pause
      if (this.silenceStartTs !== null) {
        const silenceDuration = ts - this.silenceStartTs;
        if (silenceDuration >= this.thresholdMs) {
          this.longPauses.push(this.silenceStartTs);
        }
      }
      this.silenceStartTs = null;
      return 0;
    }

    // Currently silent
    if (this.silenceStartTs === null) {
      this.silenceStartTs = ts;
    }
    return ts - this.silenceStartTs;
  }

  /**
   * Count long pauses within the given window.
   */
  getLongPauseCount(windowMs: number, now: number): number {
    const cutoff = now - windowMs;
    return this.longPauses.filter((ts) => ts >= cutoff).length;
  }

  /**
   * Prune old pause records outside the window.
   */
  prune(windowMs: number, now: number): void {
    const cutoff = now - windowMs;
    this.longPauses = this.longPauses.filter((ts) => ts >= cutoff);
  }

  reset(): void {
    this.silenceStartTs = null;
    this.longPauses = [];
  }
}
