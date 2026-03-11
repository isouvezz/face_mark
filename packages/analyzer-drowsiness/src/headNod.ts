import type { HeadNodEvent } from './types.js';

/** Pitch drop threshold in degrees to initiate a nod */
const NOD_PITCH_DROP_THRESHOLD = 10;

/** Maximum time (ms) for the pitch to drop to trigger nod start */
const NOD_DROP_WINDOW_MS = 500;

/** Maximum time (ms) for recovery after a drop */
const NOD_RECOVERY_WINDOW_MS = 1500;

/**
 * Detects head nodding: sudden pitch drops followed by recovery,
 * characteristic of drowsy head bobs.
 */
export class HeadNodDetector {
  private nods: HeadNodEvent[] = [];

  // Tracking state for pitch transitions
  private baselinePitch: number | null = null;
  private baselineTs: number | null = null;
  private dropDetected = false;
  private dropTs: number | null = null;
  private lowestPitch: number | null = null;

  /**
   * Call every frame with the current head pitch (degrees) and timestamp.
   */
  update(pitch: number, ts: number): void {
    if (this.baselinePitch === null) {
      this.baselinePitch = pitch;
      this.baselineTs = ts;
      return;
    }

    if (!this.dropDetected) {
      // Check for a significant pitch drop (head dropping down = pitch decreases)
      const pitchDrop = this.baselinePitch - pitch;

      if (pitchDrop >= NOD_PITCH_DROP_THRESHOLD) {
        const elapsed = ts - this.baselineTs!;
        if (elapsed <= NOD_DROP_WINDOW_MS) {
          // Significant drop within time window
          this.dropDetected = true;
          this.dropTs = ts;
          this.lowestPitch = pitch;
        } else {
          // Too slow — reset baseline
          this.baselinePitch = pitch;
          this.baselineTs = ts;
        }
      } else if (pitchDrop < 0) {
        // Pitch is rising or staying steady; update baseline
        this.baselinePitch = pitch;
        this.baselineTs = ts;
      }
    } else {
      // We detected a drop; track the lowest point
      if (this.lowestPitch !== null && pitch < this.lowestPitch) {
        this.lowestPitch = pitch;
      }

      // Check for recovery
      const recoveryAmount = pitch - this.lowestPitch!;
      const timeSinceDrop = ts - this.dropTs!;

      if (recoveryAmount >= NOD_PITCH_DROP_THRESHOLD * 0.5) {
        // Head recovered — record nod
        if (timeSinceDrop <= NOD_RECOVERY_WINDOW_MS) {
          this.nods.push({ ts });
        }
        // Reset state
        this.dropDetected = false;
        this.dropTs = null;
        this.lowestPitch = null;
        this.baselinePitch = pitch;
        this.baselineTs = ts;
      } else if (timeSinceDrop > NOD_RECOVERY_WINDOW_MS) {
        // Timed out waiting for recovery — reset
        this.dropDetected = false;
        this.dropTs = null;
        this.lowestPitch = null;
        this.baselinePitch = pitch;
        this.baselineTs = ts;
      }
    }
  }

  /**
   * Get head nod frequency (nods per minute) within the given window.
   */
  getFrequency(windowMs: number, currentTs: number): number {
    const cutoff = currentTs - windowMs;
    const nodsInWindow = this.nods.filter((n) => n.ts >= cutoff);
    const windowMinutes = windowMs / 60_000;
    if (windowMinutes === 0) return 0;
    return nodsInWindow.length / windowMinutes;
  }

  /** Reset all internal state. */
  reset(): void {
    this.nods = [];
    this.baselinePitch = null;
    this.baselineTs = null;
    this.dropDetected = false;
    this.dropTs = null;
    this.lowestPitch = null;
  }
}
