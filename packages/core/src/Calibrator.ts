import type {
  CalibrationData,
  FrameFeatures,
  HeadPose,
  NormalizedLandmark,
} from './types.js';
import {
  LEFT_EYE_INDICES,
  RIGHT_EYE_INDICES,
  HEAD_POSE_INDICES,
  BLINK_MIN_DURATION_MS,
  BLINK_MAX_DURATION_MS,
  DEFAULT_EAR_THRESHOLD,
} from './constants.js';

// ─── EAR helpers ────────────────────────────────────────────

/** Euclidean distance between two NormalizedLandmarks */
function dist(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Eye Aspect Ratio for 6 ordered landmarks [p1, p2, p3, p4, p5, p6].
 * EAR = (|p2-p6| + |p3-p5|) / (2 * |p1-p4|)
 */
function computeEAR(landmarks: NormalizedLandmark[], indices: readonly number[]): number {
  const p1 = landmarks[indices[0]];
  const p2 = landmarks[indices[1]];
  const p3 = landmarks[indices[2]];
  const p4 = landmarks[indices[3]];
  const p5 = landmarks[indices[4]];
  const p6 = landmarks[indices[5]];

  if (!p1 || !p2 || !p3 || !p4 || !p5 || !p6) return 0;

  const vertical1 = dist(p2, p6);
  const vertical2 = dist(p3, p5);
  const horizontal = dist(p1, p4);

  if (horizontal === 0) return 0;
  return (vertical1 + vertical2) / (2 * horizontal);
}

/** Average EAR across both eyes */
function computeAvgEAR(landmarks: NormalizedLandmark[]): number {
  const left = computeEAR(landmarks, LEFT_EYE_INDICES);
  const right = computeEAR(landmarks, RIGHT_EYE_INDICES);
  return (left + right) / 2;
}

// ─── Head pose from landmarks ───────────────────────────────

function computeHeadPose(landmarks: NormalizedLandmark[]): HeadPose {
  const nose = landmarks[HEAD_POSE_INDICES.noseTip];
  const forehead = landmarks[HEAD_POSE_INDICES.forehead];
  const chin = landmarks[HEAD_POSE_INDICES.chin];
  const leftEar = landmarks[HEAD_POSE_INDICES.leftEarTragion];
  const rightEar = landmarks[HEAD_POSE_INDICES.rightEarTragion];

  if (!nose || !forehead || !chin || !leftEar || !rightEar) {
    return { yaw: 0, pitch: 0, roll: 0 };
  }

  // Yaw: asymmetry between nose and ear midpoint on x-axis
  const earMidX = (leftEar.x + rightEar.x) / 2;
  const yaw = (nose.x - earMidX) * 180; // rough degrees mapping

  // Pitch: vertical displacement of nose relative to forehead-chin midpoint
  const vertMidY = (forehead.y + chin.y) / 2;
  const pitch = (vertMidY - nose.y) * 180;

  // Roll: angle of the line between the two ears
  const roll = Math.atan2(rightEar.y - leftEar.y, rightEar.x - leftEar.x) * (180 / Math.PI);

  return { yaw, pitch, roll };
}

// ─── Calibrator ─────────────────────────────────────────────

interface BlinkEvent {
  startTs: number;
  endTs: number;
}

/**
 * Collects FrameFeatures over a calibration period and computes baseline values.
 */
export class Calibrator {
  private frames: FrameFeatures[] = [];
  private startTs: number | null = null;
  private durationMs = 0;
  private complete = false;
  private result: CalibrationData | null = null;

  /** Begin calibration for a specified duration */
  start(durationMs: number): void {
    this.reset();
    this.durationMs = durationMs;
    this.startTs = null; // will be set from first frame timestamp
  }

  /** Add a frame during calibration */
  addFrame(features: FrameFeatures): void {
    if (this.complete) return;
    if (this.durationMs === 0) return; // not started

    if (this.startTs === null) {
      this.startTs = features.ts;
    }

    this.frames.push(features);

    // Check if calibration duration has elapsed
    const elapsed = features.ts - this.startTs;
    if (elapsed >= this.durationMs) {
      this.finalize();
    }
  }

  /** Whether calibration has completed */
  get isComplete(): boolean {
    return this.complete;
  }

  /** Get calibration result, or null if not yet complete */
  getResult(): CalibrationData | null {
    return this.result;
  }

  /** Reset to initial state */
  reset(): void {
    this.frames = [];
    this.startTs = null;
    this.durationMs = 0;
    this.complete = false;
    this.result = null;
  }

  // ─── Private ────────────────────────────────────────────

  private finalize(): void {
    this.complete = true;

    if (this.frames.length === 0) {
      this.result = null;
      return;
    }

    // Filter frames that have at least one face with enough landmarks
    const validFrames = this.frames.filter(
      (f) => f.landmarks.length > 0 && f.landmarks[0].length > 0,
    );

    if (validFrames.length === 0) {
      this.result = null;
      return;
    }

    const actualDuration = validFrames[validFrames.length - 1].ts - validFrames[0].ts;

    // --- EAR baseline (average EAR across all valid frames, first face) ---
    const earValues = validFrames.map((f) => computeAvgEAR(f.landmarks[0]));
    const earBaseline =
      earValues.reduce((sum, v) => sum + v, 0) / earValues.length;

    // --- Blink detection for frequency & duration baselines ---
    const earThreshold = earBaseline > 0 ? earBaseline * 0.7 : DEFAULT_EAR_THRESHOLD;
    const blinks = this.detectBlinks(validFrames, earThreshold);

    const durationMinutes = Math.max(actualDuration / 60_000, 1 / 60); // avoid div-by-zero
    const blinkFrequencyBaseline = blinks.length / durationMinutes;

    let blinkDurationBaseline = 0;
    if (blinks.length > 0) {
      const totalDur = blinks.reduce((s, b) => s + (b.endTs - b.startTs), 0);
      blinkDurationBaseline = totalDur / blinks.length;
    }

    // --- Head pose baseline (average) ---
    const poses = validFrames.map((f) => computeHeadPose(f.landmarks[0]));
    const headPoseBaseline: HeadPose = {
      yaw: poses.reduce((s, p) => s + p.yaw, 0) / poses.length,
      pitch: poses.reduce((s, p) => s + p.pitch, 0) / poses.length,
      roll: poses.reduce((s, p) => s + p.roll, 0) / poses.length,
    };

    this.result = {
      earBaseline,
      blinkFrequencyBaseline,
      blinkDurationBaseline,
      headPoseBaseline,
      collectedFrames: validFrames.length,
      durationMs: actualDuration,
    };
  }

  /**
   * Simple blink detector: EAR drops below threshold for a valid duration range.
   */
  private detectBlinks(
    frames: FrameFeatures[],
    threshold: number,
  ): BlinkEvent[] {
    const blinks: BlinkEvent[] = [];
    let blinkStart: number | null = null;

    for (const frame of frames) {
      const ear = computeAvgEAR(frame.landmarks[0]);
      if (ear < threshold) {
        if (blinkStart === null) {
          blinkStart = frame.ts;
        }
      } else {
        if (blinkStart !== null) {
          const duration = frame.ts - blinkStart;
          if (
            duration >= BLINK_MIN_DURATION_MS &&
            duration <= BLINK_MAX_DURATION_MS
          ) {
            blinks.push({ startTs: blinkStart, endTs: frame.ts });
          }
          blinkStart = null;
        }
      }
    }

    return blinks;
  }
}
