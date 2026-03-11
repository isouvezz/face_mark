import type {
  Analyzer,
  AttentionResult,
  FrameFeatures,
  RingBufferReadonly,
  CalibrationData,
  HeadPose,
} from '@face-mark/core';
import { DEFAULT_WINDOW_SIZE_SECONDS } from '@face-mark/core';
import { extractHeadPoseFromMatrix, estimateHeadPoseFromLandmarks } from './headPose.js';
import { estimateGazeDirection } from './gaze.js';
import { calculateFrontalScore, isFrontalMaintained } from './frontal.js';
import { isOffScreen, calculateOffscreenRatio } from './offscreen.js';
import { calculateHeadStability } from './stability.js';
import { calculateAttentionScore } from './score.js';
import type { GazeDirection } from './types.js';

/**
 * AttentionAnalyzer computes attention metrics from head pose and gaze direction.
 *
 * It implements the Analyzer<AttentionResult> interface and can be registered
 * with the face-mark engine.
 */
export class AttentionAnalyzer implements Analyzer<AttentionResult> {
  readonly name = 'attention';
  readonly version = '1.0.0';

  private headPoseBaseline: HeadPose | null = null;
  private windowMs: number;

  constructor(windowSizeSeconds: number = DEFAULT_WINDOW_SIZE_SECONDS) {
    this.windowMs = windowSizeSeconds * 1000;
  }

  /**
   * Accept calibration data. Stores head pose baseline for future reference.
   * Calibration is NOT required for this analyzer to function.
   */
  onCalibrated(baseline: CalibrationData): void {
    this.headPoseBaseline = baseline.headPoseBaseline;
  }

  /**
   * Analyze a single frame for attention metrics.
   * Returns null if no face is detected.
   */
  analyze(
    features: FrameFeatures,
    history: RingBufferReadonly<FrameFeatures>,
  ): AttentionResult | null {
    // No face detected
    if (features.landmarks.length === 0 || features.landmarks[0].length === 0) {
      return null;
    }

    // Extract head pose: prefer transformation matrix, fallback to landmarks
    let pose: HeadPose;
    if (features.transformMatrix && features.transformMatrix.length >= 16) {
      pose = extractHeadPoseFromMatrix(features.transformMatrix);
    } else {
      pose = estimateHeadPoseFromLandmarks(features.landmarks[0]);
    }

    // Estimate gaze direction from blendshapes if available
    let gaze: GazeDirection | undefined;
    if (features.blendshapes && features.blendshapes.length > 0) {
      gaze = estimateGazeDirection(features.blendshapes[0]);
    }

    // Calculate current-frame frontal score
    const frontalScore = calculateFrontalScore(pose);

    // Check if off-screen
    const offScreen = isOffScreen(pose, gaze);

    // Calculate sliding-window metrics
    const offscreenRatio = calculateOffscreenRatio(history, this.windowMs);
    const gazeOnscreenRatio = 1 - offscreenRatio;
    const frontalMaintained = isFrontalMaintained(history, this.windowMs);
    const headStability = calculateHeadStability(history, this.windowMs);

    // Calculate overall attention score
    const score = calculateAttentionScore(frontalScore, gazeOnscreenRatio, headStability);

    return {
      score,
      gazeOffscreenRatio: offscreenRatio,
      headYaw: pose.yaw,
      headPitch: pose.pitch,
      headRoll: pose.roll,
      frontalMaintained,
    };
  }

  /** Reset internal state. */
  reset(): void {
    this.headPoseBaseline = null;
  }

  /** Clean up resources. */
  dispose(): void {
    this.headPoseBaseline = null;
  }
}
