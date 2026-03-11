import { MAR_YAWN_THRESHOLD, YAWN_MIN_DURATION_MS } from '@face-mark/core';
import type { YawnEvent } from './types.js';

/**
 * Tracks yawn events over time.
 * A yawn is defined as MAR exceeding the threshold for at least 1 second continuously.
 */
export class YawnDetector {
  private readonly threshold: number;
  private yawns: YawnEvent[] = [];
  private yawnStartTs: number | null = null;
  private currentlyYawning = false;

  constructor(threshold: number = MAR_YAWN_THRESHOLD) {
    this.threshold = threshold;
  }

  /**
   * Call every frame with the current MAR and timestamp.
   */
  update(mar: number, ts: number): void {
    if (mar > this.threshold) {
      if (this.yawnStartTs === null) {
        this.yawnStartTs = ts;
      }

      const duration = ts - this.yawnStartTs;
      if (duration >= YAWN_MIN_DURATION_MS) {
        this.currentlyYawning = true;
      }
    } else {
      // Mouth closed
      if (this.currentlyYawning && this.yawnStartTs !== null) {
        const durationMs = ts - this.yawnStartTs;
        this.yawns.push({
          startTs: this.yawnStartTs,
          endTs: ts,
          durationMs,
        });
      }

      this.yawnStartTs = null;
      this.currentlyYawning = false;
    }
  }

  /** Whether the user is currently in a yawn. */
  isCurrentlyYawning(): boolean {
    return this.currentlyYawning;
  }

  /**
   * Get yawn frequency (yawns per minute) within the given window.
   */
  getFrequency(windowMs: number, currentTs: number): number {
    const cutoff = currentTs - windowMs;
    const yawnsInWindow = this.yawns.filter((y) => y.endTs >= cutoff);
    const windowMinutes = windowMs / 60_000;
    if (windowMinutes === 0) return 0;
    return yawnsInWindow.length / windowMinutes;
  }

  /** Reset all internal state. */
  reset(): void {
    this.yawns = [];
    this.yawnStartTs = null;
    this.currentlyYawning = false;
  }
}
