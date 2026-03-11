import type {
  Analyzer,
  CalibrationData,
  FrameFeatures,
  RingBufferReadonly,
  NormalizedLandmark,
} from '@face-mark/core';
import {
  DEFAULT_EAR_THRESHOLD,
  DEFAULT_WINDOW_SIZE_SECONDS,
  EAR_BASELINE_RATIO,
  HEAD_POSE_INDICES,
} from '@face-mark/core';
import type { DrowsinessResult } from './types.js';
import { calculateAverageEAR } from './ear.js';
import { calculateMAR } from './mar.js';
import { BlinkDetector } from './blink.js';
import { calculatePERCLOS } from './perclos.js';
import { HeadNodDetector } from './headNod.js';
import { YawnDetector } from './yawn.js';
import { calculateDrowsinessScore } from './score.js';

/**
 * Compute a rough head pitch from face landmarks.
 */
function computePitch(landmarks: NormalizedLandmark[]): number {
  const nose = landmarks[HEAD_POSE_INDICES.noseTip];
  const forehead = landmarks[HEAD_POSE_INDICES.forehead];
  const chin = landmarks[HEAD_POSE_INDICES.chin];

  if (!nose || !forehead || !chin) return 0;

  const vertMidY = (forehead.y + chin.y) / 2;
  return (vertMidY - nose.y) * 180;
}

/**
 * DrowsinessAnalyzer implements the Analyzer<DrowsinessResult> interface.
 *
 * It orchestrates:
 * - BlinkDetector for blink rate and eye closure tracking
 * - HeadNodDetector for drowsy head bob detection
 * - YawnDetector for yawn tracking
 * - PERCLOS calculation
 * - Composite drowsiness score computation
 */
export class DrowsinessAnalyzer implements Analyzer<DrowsinessResult> {
  readonly name = 'drowsiness';
  readonly version = '1.0.0';

  private earThreshold = DEFAULT_EAR_THRESHOLD;
  private blinkDetector = new BlinkDetector(this.earThreshold);
  private headNodDetector = new HeadNodDetector();
  private yawnDetector = new YawnDetector();

  private calibrated = false;
  private blinkFrequencyBaseline = 0;
  private blinkDurationBaseline = 0;

  private readonly windowMs: number;

  constructor(windowSizeSeconds: number = DEFAULT_WINDOW_SIZE_SECONDS) {
    this.windowMs = windowSizeSeconds * 1000;
  }

  /**
   * Receive calibration baseline. Adjusts EAR threshold and stores baselines.
   */
  onCalibrated(baseline: CalibrationData): void {
    this.earThreshold =
      baseline.earBaseline > 0
        ? baseline.earBaseline * EAR_BASELINE_RATIO
        : DEFAULT_EAR_THRESHOLD;

    this.blinkFrequencyBaseline = baseline.blinkFrequencyBaseline;
    this.blinkDurationBaseline = baseline.blinkDurationBaseline;

    // Recreate blink detector with new threshold
    this.blinkDetector = new BlinkDetector(this.earThreshold);
    this.headNodDetector.reset();
    this.yawnDetector.reset();

    this.calibrated = true;
  }

  /**
   * Analyze a single frame. Returns null if no face detected or not calibrated.
   */
  analyze(
    features: FrameFeatures,
    history: RingBufferReadonly<FrameFeatures>,
  ): DrowsinessResult | null {
    // Require calibration
    if (!this.calibrated) return null;

    // Require at least one face with landmarks
    if (features.landmarks.length === 0 || features.landmarks[0].length === 0) {
      return null;
    }

    const landmarks = features.landmarks[0];
    const ts = features.ts;

    // --- Compute per-frame metrics ---
    const ear = calculateAverageEAR(landmarks);
    const mar = calculateMAR(landmarks);
    const pitch = computePitch(landmarks);

    // --- Update detectors ---
    this.blinkDetector.update(ear, ts);
    this.headNodDetector.update(pitch, ts);
    this.yawnDetector.update(mar, ts);

    // --- Compute aggregate metrics ---
    const perclos = calculatePERCLOS(history, this.earThreshold, this.windowMs);
    const blinkRate = this.blinkDetector.getBlinkRate(this.windowMs, ts);
    const blinkDurationMs = this.blinkDetector.getAverageBlinkDuration(this.windowMs, ts);
    const eyeClosureDurationMs = this.blinkDetector.getCurrentClosureDuration(ts);
    const yawning = this.yawnDetector.isCurrentlyYawning();
    const headNodFrequency = this.headNodDetector.getFrequency(this.windowMs, ts);
    const yawnFrequency = this.yawnDetector.getFrequency(this.windowMs, ts);

    // --- Calculate composite score ---
    const score = calculateDrowsinessScore({
      perclos,
      blinkDurationDelta: blinkDurationMs - this.blinkDurationBaseline,
      blinkFrequencyDelta: blinkRate - this.blinkFrequencyBaseline,
      yawnFrequency,
      headNodFrequency,
    });

    return {
      score,
      perclos,
      blinkRate,
      blinkDurationMs,
      eyeClosureDurationMs,
      yawning,
      headNodding: headNodFrequency > 0,
    };
  }

  /** Reset all internal state. */
  reset(): void {
    this.blinkDetector.reset();
    this.headNodDetector.reset();
    this.yawnDetector.reset();
    this.calibrated = false;
    this.earThreshold = DEFAULT_EAR_THRESHOLD;
    this.blinkFrequencyBaseline = 0;
    this.blinkDurationBaseline = 0;
  }

  /** Clean up resources. */
  dispose(): void {
    this.reset();
  }
}
