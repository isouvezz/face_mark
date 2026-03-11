import type { FrameFeatures, RingBufferReadonly } from '@face-mark/core';
import { calculateAverageEAR } from './ear.js';

/**
 * Calculate PERCLOS: the percentage of frames in which eyes are closed
 * within the given sliding window.
 *
 * @param history - Ring buffer of recent FrameFeatures
 * @param earThreshold - EAR value below which eyes are considered closed
 * @param windowMs - Sliding window duration in milliseconds
 * @returns A value between 0 and 1 representing the fraction of closed-eye frames
 */
export function calculatePERCLOS(
  history: RingBufferReadonly<FrameFeatures>,
  earThreshold: number,
  windowMs: number,
): number {
  const frames = history.getInWindow(windowMs, (f) => f.ts);

  if (frames.length === 0) return 0;

  let closedCount = 0;

  for (const frame of frames) {
    if (frame.landmarks.length === 0 || frame.landmarks[0].length === 0) {
      continue;
    }

    const ear = calculateAverageEAR(frame.landmarks[0]);
    if (ear < earThreshold) {
      closedCount++;
    }
  }

  return closedCount / frames.length;
}
