export type { DrowsinessResult } from '@face-mark/core';

/** Internal blink event recorded by BlinkDetector */
export interface BlinkEvent {
  startTs: number;
  endTs: number;
  durationMs: number;
}

/** Internal head nod event */
export interface HeadNodEvent {
  ts: number;
}

/** Internal yawn event */
export interface YawnEvent {
  startTs: number;
  endTs: number;
  durationMs: number;
}

/** Metrics fed into the drowsiness score calculation */
export interface DrowsinessMetrics {
  /** PERCLOS value (0-1) */
  perclos: number;
  /** Current avg blink duration minus baseline avg (ms) */
  blinkDurationDelta: number;
  /** |current blink freq - baseline blink freq| (blinks/min) */
  blinkFrequencyDelta: number;
  /** Yawns per minute */
  yawnFrequency: number;
  /** Head nods per minute */
  headNodFrequency: number;
}
