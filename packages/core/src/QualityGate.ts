import type {
  Analyzer,
  CalibrationData,
  FrameFeatures,
  QualityResult,
  RingBufferReadonly,
} from './types.js';
import {
  HEAD_POSE_INDICES,
  QUALITY_FRONTAL_THRESHOLD,
  QUALITY_CONFIDENCE_THRESHOLD,
} from './constants.js';

/**
 * Built-in analyzer that validates face quality before other analyzers run.
 * Checks face detection, frontal orientation, occlusion, and overall confidence.
 */
export class QualityGate implements Analyzer<QualityResult> {
  readonly name = 'quality' as const;
  readonly version = '1.0.0';

  onCalibrated(_baseline: CalibrationData): void {
    // QualityGate does not need calibration data
  }

  analyze(
    features: FrameFeatures,
    _history: RingBufferReadonly<FrameFeatures>,
  ): QualityResult {
    const faceDetected =
      features.landmarks.length > 0 && features.landmarks[0].length > 0;

    if (!faceDetected) {
      return {
        valid: false,
        faceDetected: false,
        frontalScore: 0,
        occlusionScore: 1,
        lightingScore: 0.5, // unknown without face
        confidence: 0,
      };
    }

    const landmarks = features.landmarks[0];

    // --- Frontal score (from head pose landmarks) ---
    const frontalScore = this.computeFrontalScore(landmarks, features);

    // --- Occlusion score (from landmark visibility) ---
    const occlusionScore = this.computeOcclusionScore(landmarks);

    // --- Lighting score (approximation from landmark spread/consistency) ---
    const lightingScore = this.computeLightingScore(landmarks);

    // --- Overall confidence (weighted average) ---
    const confidence =
      frontalScore * 0.4 +
      (1 - occlusionScore) * 0.3 +
      lightingScore * 0.3;

    const valid =
      frontalScore >= QUALITY_FRONTAL_THRESHOLD &&
      confidence >= QUALITY_CONFIDENCE_THRESHOLD;

    return {
      valid,
      faceDetected,
      frontalScore,
      occlusionScore,
      lightingScore,
      confidence,
    };
  }

  reset(): void {
    // No internal state to reset
  }

  dispose(): void {
    // No resources to clean up
  }

  // ─── Private ────────────────────────────────────────────

  private computeFrontalScore(
    landmarks: FrameFeatures['landmarks'][0],
    features: FrameFeatures,
  ): number {
    // If we have a transform matrix, derive from that
    if (features.transformMatrix && features.transformMatrix.length >= 16) {
      // Extract rotation from 4x4 row-major matrix
      // Diagonal elements approximate cos of rotation angles when near identity
      const m = features.transformMatrix;
      // Simple heuristic: the more diagonal-dominant, the more frontal
      const trace = m[0] + m[5] + m[10];
      // trace of rotation matrix = 1 + 2*cos(angle), max = 3 when no rotation
      const cosAngle = Math.max(-1, Math.min(1, (trace - 1) / 2));
      return Math.max(0, Math.min(1, (cosAngle + 1) / 2));
    }

    // Fallback: use landmark-based estimation
    const nose = landmarks[HEAD_POSE_INDICES.noseTip];
    const leftEar = landmarks[HEAD_POSE_INDICES.leftEarTragion];
    const rightEar = landmarks[HEAD_POSE_INDICES.rightEarTragion];
    const forehead = landmarks[HEAD_POSE_INDICES.forehead];
    const chin = landmarks[HEAD_POSE_INDICES.chin];

    if (!nose || !leftEar || !rightEar || !forehead || !chin) {
      return 0;
    }

    // Yaw symmetry: nose should be midway between ears on x-axis
    const earMidX = (leftEar.x + rightEar.x) / 2;
    const earSpan = Math.abs(rightEar.x - leftEar.x);
    const yawDeviation = earSpan > 0 ? Math.abs(nose.x - earMidX) / earSpan : 1;
    const yawScore = Math.max(0, 1 - yawDeviation * 4);

    // Pitch symmetry: nose should be between forehead and chin
    const vertMidY = (forehead.y + chin.y) / 2;
    const vertSpan = Math.abs(chin.y - forehead.y);
    const pitchDeviation = vertSpan > 0 ? Math.abs(nose.y - vertMidY) / vertSpan : 1;
    const pitchScore = Math.max(0, 1 - pitchDeviation * 4);

    return yawScore * 0.6 + pitchScore * 0.4;
  }

  private computeOcclusionScore(landmarks: FrameFeatures['landmarks'][0]): number {
    // Check average visibility of key landmarks
    const keyIndices = [
      HEAD_POSE_INDICES.noseTip,
      HEAD_POSE_INDICES.forehead,
      HEAD_POSE_INDICES.chin,
      HEAD_POSE_INDICES.leftEarTragion,
      HEAD_POSE_INDICES.rightEarTragion,
    ];

    let totalVisibility = 0;
    let count = 0;

    for (const idx of keyIndices) {
      const lm = landmarks[idx];
      if (lm) {
        totalVisibility += lm.visibility ?? 1;
        count++;
      }
    }

    if (count === 0) return 1; // fully occluded

    const avgVisibility = totalVisibility / count;
    // Invert: 0 = no occlusion, 1 = full occlusion
    return Math.max(0, Math.min(1, 1 - avgVisibility));
  }

  private computeLightingScore(landmarks: FrameFeatures['landmarks'][0]): number {
    // Heuristic: if we have a good spread of landmarks with good visibility,
    // lighting is probably adequate. In a real system we'd analyze pixel intensity.
    if (landmarks.length < 100) return 0.3;

    // Check landmark spread (face should occupy reasonable area)
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    for (const lm of landmarks) {
      if (lm.x < minX) minX = lm.x;
      if (lm.x > maxX) maxX = lm.x;
      if (lm.y < minY) minY = lm.y;
      if (lm.y > maxY) maxY = lm.y;
    }

    const spreadX = maxX - minX;
    const spreadY = maxY - minY;
    const area = spreadX * spreadY;

    // Face should occupy at least some portion of the frame
    // Typical face occupies 5-30% of frame area
    if (area < 0.01) return 0.2;
    if (area > 0.5) return 0.7; // too close might cause lighting issues

    return Math.min(1, 0.5 + area);
  }
}
