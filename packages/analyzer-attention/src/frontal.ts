import type { HeadPose, RingBufferReadonly, FrameFeatures } from '@face-mark/core';
import { FRONTAL_MAINTAINED_THRESHOLD, FRONTAL_MAINTAINED_RATIO } from '@face-mark/core';
import { clamp } from './math.js';
import { extractHeadPoseFromMatrix, estimateHeadPoseFromLandmarks } from './headPose.js';

/** Maximum yaw (degrees) at which frontal score reaches 0. */
const MAX_YAW = 45;

/** Maximum pitch (degrees) at which frontal score reaches 0. */
const MAX_PITCH = 30;

/** Yaw weight in frontal score calculation. */
const YAW_WEIGHT = 0.6;

/** Pitch weight in frontal score calculation. */
const PITCH_WEIGHT = 0.4;

/**
 * Calculate how frontal the face is.
 * @returns Score from 0 to 1, where 1 = perfectly frontal.
 */
export function calculateFrontalScore(pose: HeadPose): number {
  const yawPenalty = clamp(Math.abs(pose.yaw) / MAX_YAW, 0, 1);
  const pitchPenalty = clamp(Math.abs(pose.pitch) / MAX_PITCH, 0, 1);

  const score = 1 - (YAW_WEIGHT * yawPenalty + PITCH_WEIGHT * pitchPenalty);
  return clamp(score, 0, 1);
}

/**
 * Check if frontal gaze is maintained in a sliding window.
 *
 * Frontal is maintained when the ratio of frames with frontalScore above
 * FRONTAL_MAINTAINED_THRESHOLD exceeds FRONTAL_MAINTAINED_RATIO.
 */
export function isFrontalMaintained(
  history: RingBufferReadonly<FrameFeatures>,
  windowMs: number,
): boolean {
  const frames = history.getInWindow(windowMs, (f) => f.ts);
  if (frames.length === 0) return false;

  let frontalCount = 0;
  for (const frame of frames) {
    const pose = extractPoseFromFrame(frame);
    if (pose === null) continue;

    const score = calculateFrontalScore(pose);
    if (score >= FRONTAL_MAINTAINED_THRESHOLD) {
      frontalCount++;
    }
  }

  return frontalCount / frames.length >= FRONTAL_MAINTAINED_RATIO;
}

/**
 * Extract head pose from a frame, preferring the transformation matrix.
 * Returns null if no face landmarks are available.
 */
function extractPoseFromFrame(frame: FrameFeatures): HeadPose | null {
  if (frame.transformMatrix && frame.transformMatrix.length >= 16) {
    return extractHeadPoseFromMatrix(frame.transformMatrix);
  }
  if (frame.landmarks.length > 0 && frame.landmarks[0].length > 0) {
    return estimateHeadPoseFromLandmarks(frame.landmarks[0]);
  }
  return null;
}
