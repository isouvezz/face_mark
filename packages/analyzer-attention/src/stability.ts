import type { RingBufferReadonly, FrameFeatures } from '@face-mark/core';
import { extractHeadPoseFromMatrix, estimateHeadPoseFromLandmarks } from './headPose.js';
import { standardDeviation, clamp } from './math.js';

/**
 * Maximum standard deviation (in degrees) that maps to stability = 0.
 * Beyond this, movement is considered maximally unstable.
 */
const MAX_STD_DEV = 15;

/**
 * Calculate how stable the head position is in a sliding window.
 *
 * Measures the standard deviation of yaw and pitch over the window.
 * Low standard deviation = high stability.
 *
 * @returns Stability score from 0 to 1, where 1 = perfectly still.
 */
export function calculateHeadStability(
  history: RingBufferReadonly<FrameFeatures>,
  windowMs: number,
): number {
  const frames = history.getInWindow(windowMs, (f) => f.ts);
  if (frames.length < 2) return 1; // Not enough data to measure instability

  const yaws: number[] = [];
  const pitches: number[] = [];

  for (const frame of frames) {
    let pose = null;
    if (frame.transformMatrix && frame.transformMatrix.length >= 16) {
      pose = extractHeadPoseFromMatrix(frame.transformMatrix);
    } else if (frame.landmarks.length > 0 && frame.landmarks[0].length > 0) {
      pose = estimateHeadPoseFromLandmarks(frame.landmarks[0]);
    }

    if (pose !== null) {
      yaws.push(pose.yaw);
      pitches.push(pose.pitch);
    }
  }

  if (yaws.length < 2) return 1;

  const yawStd = standardDeviation(yaws);
  const pitchStd = standardDeviation(pitches);

  // Combine yaw and pitch instability (equal weight)
  const combinedStd = (yawStd + pitchStd) / 2;

  // Map to 0-1 score: 0 std dev = 1 (stable), MAX_STD_DEV+ = 0 (unstable)
  return clamp(1 - combinedStd / MAX_STD_DEV, 0, 1);
}
