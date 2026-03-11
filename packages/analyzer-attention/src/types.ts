export type { AttentionResult } from '@face-mark/core';

/** Estimated gaze direction from blendshapes. */
export interface GazeDirection {
  /** Horizontal gaze: -1 (left) to +1 (right) */
  horizontal: number;
  /** Vertical gaze: -1 (down) to +1 (up) */
  vertical: number;
}
