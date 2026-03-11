import type { BlendshapeEntry } from '@face-mark/core';

/**
 * High-level expression features derived from raw blendshapes.
 * All values are normalized 0-1.
 */
export interface ExpressionFeatures {
  /** Average of mouthSmileLeft + mouthSmileRight */
  smile: number;
  /** Average of browDownLeft + browDownRight */
  browTension: number;
  /** jawOpen value */
  mouthOpen: number;
  /** Derived jaw tension (mouthClose blendshape) */
  jawClench: number;
  /** Average of eyeWideLeft + eyeWideRight */
  eyeWide: number;
  /** mouthPucker value */
  lipPurse: number;
}

/**
 * Convert an array of BlendshapeEntry to a name→score map for fast lookup.
 * Pure function — no side effects.
 */
export function blendshapesToMap(
  entries: BlendshapeEntry[],
): Record<string, number> {
  const map: Record<string, number> = {};
  for (const entry of entries) {
    map[entry.categoryName] = entry.score;
  }
  return map;
}

/**
 * Look up a blendshape value, defaulting to 0 if absent.
 */
function get(map: Record<string, number>, key: string): number {
  return map[key] ?? 0;
}

/**
 * Extract high-level expression features from a blendshape map.
 * Pure function — no side effects.
 */
export function extractExpressionFeatures(
  blendshapes: Record<string, number>,
): ExpressionFeatures {
  const smile =
    (get(blendshapes, 'mouthSmileLeft') +
      get(blendshapes, 'mouthSmileRight')) /
    2;

  const browTension =
    (get(blendshapes, 'browDownLeft') + get(blendshapes, 'browDownRight')) / 2;

  const mouthOpen = get(blendshapes, 'jawOpen');

  const jawClench = get(blendshapes, 'mouthClose');

  const eyeWide =
    (get(blendshapes, 'eyeWideLeft') + get(blendshapes, 'eyeWideRight')) / 2;

  const lipPurse = get(blendshapes, 'mouthPucker');

  return { smile, browTension, mouthOpen, jawClench, eyeWide, lipPurse };
}
