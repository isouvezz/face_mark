import { BLINK_MIN_DURATION_MS, BLINK_MAX_DURATION_MS } from '@face-mark/core';
import type { BlinkEvent } from './types.js';

/**
 * Tracks blink events using EAR state transitions.
 *
 * A blink is defined as EAR dropping below threshold and then rising above it.
 * Blinks shorter than BLINK_MIN_DURATION_MS are considered noise and discarded.
 * Blinks longer than BLINK_MAX_DURATION_MS are extended closures, not blinks.
 */
export class BlinkDetector {
  private readonly earThreshold: number;
  private blinks: BlinkEvent[] = [];
  private eyesClosed = false;
  private closureStartTs: number | null = null;

  constructor(earThreshold: number) {
    this.earThreshold = earThreshold;
  }

  /**
   * Call every frame with the current average EAR and timestamp.
   */
  update(ear: number, ts: number): void {
    if (ear < this.earThreshold) {
      // Eyes are closed
      if (!this.eyesClosed) {
        this.eyesClosed = true;
        this.closureStartTs = ts;
      }
    } else {
      // Eyes are open
      if (this.eyesClosed && this.closureStartTs !== null) {
        const durationMs = ts - this.closureStartTs;

        // Only record as a blink if duration is within valid range
        if (durationMs >= BLINK_MIN_DURATION_MS && durationMs <= BLINK_MAX_DURATION_MS) {
          this.blinks.push({
            startTs: this.closureStartTs,
            endTs: ts,
            durationMs,
          });
        }
        // Extended closures (> BLINK_MAX_DURATION_MS) are not recorded as blinks

        this.eyesClosed = false;
        this.closureStartTs = null;
      }
    }
  }

  /** Whether eyes are currently closed (EAR below threshold). */
  get isEyesClosed(): boolean {
    return this.eyesClosed;
  }

  /**
   * Current continuous eye closure duration in milliseconds.
   * Returns 0 if eyes are open.
   */
  getCurrentClosureDuration(currentTs: number): number {
    if (!this.eyesClosed || this.closureStartTs === null) return 0;
    return currentTs - this.closureStartTs;
  }

  /**
   * Get all blink events within the last `windowMs` milliseconds.
   */
  getBlinksInWindow(windowMs: number, currentTs: number): BlinkEvent[] {
    const cutoff = currentTs - windowMs;
    return this.blinks.filter((b) => b.endTs >= cutoff);
  }

  /**
   * Blinks per minute within the given window.
   */
  getBlinkRate(windowMs: number, currentTs: number): number {
    const blinksInWindow = this.getBlinksInWindow(windowMs, currentTs);
    const windowMinutes = windowMs / 60_000;
    if (windowMinutes === 0) return 0;
    return blinksInWindow.length / windowMinutes;
  }

  /**
   * Average blink duration in milliseconds within the given window.
   */
  getAverageBlinkDuration(windowMs: number, currentTs: number): number {
    const blinksInWindow = this.getBlinksInWindow(windowMs, currentTs);
    if (blinksInWindow.length === 0) return 0;
    const totalDuration = blinksInWindow.reduce((sum, b) => sum + b.durationMs, 0);
    return totalDuration / blinksInWindow.length;
  }

  /** Reset all internal state. */
  reset(): void {
    this.blinks = [];
    this.eyesClosed = false;
    this.closureStartTs = null;
  }
}
