import type { HeadPose, RingBufferReadonly, FrameFeatures } from '@face-mark/core';
import {
  ATTENTION_YAW_THRESHOLD,
  ATTENTION_PITCH_THRESHOLD,
  ATTENTION_GAZE_THRESHOLD,
} from '@face-mark/core';
import type { GazeDirection } from './types.js';
import { extractHeadPoseFromMatrix, estimateHeadPoseFromLandmarks } from './headPose.js';

/**
 * Determine if the user is looking off-screen based on head pose and optional gaze direction.
 *
 * Off-screen if any of:
 * - |yaw| > ATTENTION_YAW_THRESHOLD (30 degrees)
 * - |pitch| > ATTENTION_PITCH_THRESHOLD (25 degrees)
 * - gaze |horizontal| > ATTENTION_GAZE_THRESHOLD (0.6)
 * - gaze |vertical| > ATTENTION_GAZE_THRESHOLD (0.6)
 */
export function isOffScreen(pose: HeadPose, gaze?: GazeDirection): boolean {
  if (Math.abs(pose.yaw) > ATTENTION_YAW_THRESHOLD) return true;
  if (Math.abs(pose.pitch) > ATTENTION_PITCH_THRESHOLD) return true;

  if (gaze) {
    if (Math.abs(gaze.horizontal) > ATTENTION_GAZE_THRESHOLD) return true;
    if (Math.abs(gaze.vertical) > ATTENTION_GAZE_THRESHOLD) return true;
  }

  return false;
}

/**
 * Calculate the ratio of off-screen frames in a sliding window.
 * @returns Ratio from 0 to 1, where 1 = all frames off-screen.
 */
export function calculateOffscreenRatio(
  history: RingBufferReadonly<FrameFeatures>,
  windowMs: number,
): number {
  const frames = history.getInWindow(windowMs, (f) => f.ts);
  if (frames.length === 0) return 0;

  let offScreenCount = 0;
  for (const frame of frames) {
    const pose = extractPoseFromFrame(frame);
    if (pose === null) {
      // No face detected counts as off-screen
      offScreenCount++;
      continue;
    }

    // We don't have gaze for historical frames without blendshapes,
    // so we only use head pose for the ratio calculation.
    if (isOffScreen(pose)) {
      offScreenCount++;
    }
  }

  return offScreenCount / frames.length;
}

/**
 * Extract head pose from a frame, preferring the transformation matrix.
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
