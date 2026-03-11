import type { BlendshapeEntry } from '@face-mark/core';
import type { GazeDirection } from './types.js';
import { clamp } from './math.js';

/**
 * Estimate gaze direction from blendshape scores.
 *
 * Horizontal: combines left/right eye look-in and look-out blendshapes.
 * Vertical: combines up/down eye look blendshapes.
 */
export function estimateGazeDirection(blendshapes: BlendshapeEntry[]): GazeDirection {
  // Convert array to map for O(1) lookup
  const bsMap = new Map<string, number>();
  for (const entry of blendshapes) {
    bsMap.set(entry.categoryName, entry.score);
  }

  const get = (name: string): number => bsMap.get(name) ?? 0;

  // Horizontal gaze:
  // Looking right: eyeLookOutRight + eyeLookInLeft (both indicate rightward gaze)
  // Looking left:  eyeLookOutLeft + eyeLookInRight (both indicate leftward gaze)
  const lookRight = (get('eyeLookOutRight') + get('eyeLookInLeft')) / 2;
  const lookLeft = (get('eyeLookOutLeft') + get('eyeLookInRight')) / 2;
  const horizontal = clamp(lookRight - lookLeft, -1, 1);

  // Vertical gaze:
  // Looking up:   average of left and right eye look-up
  // Looking down: average of left and right eye look-down
  const lookUp = (get('eyeLookUpLeft') + get('eyeLookUpRight')) / 2;
  const lookDown = (get('eyeLookDownLeft') + get('eyeLookDownRight')) / 2;
  const vertical = clamp(lookUp - lookDown, -1, 1);

  return { horizontal, vertical };
}
