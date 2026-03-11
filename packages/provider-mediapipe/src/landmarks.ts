// ============================================================
// MediaPipe Face Landmark index constants
// ============================================================

// Re-export core landmark indices
export {
  LEFT_EYE_INDICES,
  RIGHT_EYE_INDICES,
  MOUTH_INDICES,
  HEAD_POSE_INDICES,
} from '@face-mark/core';

// ============================================================
// Additional MediaPipe-specific landmark groups
// ============================================================

/** Face oval contour indices (36 points) */
export const FACE_OVAL_INDICES = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
  397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
  172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
] as const;

/** Left iris indices (4 points + center) */
export const LEFT_IRIS_INDICES = [468, 469, 470, 471, 472] as const;

/** Right iris indices (4 points + center) */
export const RIGHT_IRIS_INDICES = [473, 474, 475, 476, 477] as const;

/** Nose bridge and tip indices */
export const NOSE_INDICES = [1, 2, 3, 4, 5, 6, 168, 195, 197] as const;

/** Left eyebrow indices */
export const LEFT_EYEBROW_INDICES = [46, 53, 52, 65, 55, 107, 66, 105, 63, 70] as const;

/** Right eyebrow indices */
export const RIGHT_EYEBROW_INDICES = [276, 283, 282, 295, 285, 336, 296, 334, 293, 300] as const;

/** Upper lip outer indices */
export const UPPER_LIP_INDICES = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291] as const;

/** Lower lip outer indices */
export const LOWER_LIP_INDICES = [146, 91, 181, 84, 17, 314, 405, 321, 375, 291] as const;

// ============================================================
// ARKit-compatible blendshape names (52 shapes)
// Used by MediaPipe FaceLandmarker with outputFaceBlendshapes
// ============================================================

export const BLENDSHAPE_NAMES = [
  '_neutral',
  'browDownLeft',
  'browDownRight',
  'browInnerUp',
  'browOuterUpLeft',
  'browOuterUpRight',
  'cheekPuff',
  'cheekSquintLeft',
  'cheekSquintRight',
  'eyeBlinkLeft',
  'eyeBlinkRight',
  'eyeLookDownLeft',
  'eyeLookDownRight',
  'eyeLookInLeft',
  'eyeLookInRight',
  'eyeLookOutLeft',
  'eyeLookOutRight',
  'eyeLookUpLeft',
  'eyeLookUpRight',
  'eyeSquintLeft',
  'eyeSquintRight',
  'eyeWideLeft',
  'eyeWideRight',
  'jawForward',
  'jawLeft',
  'jawOpen',
  'jawRight',
  'mouthClose',
  'mouthDimpleLeft',
  'mouthDimpleRight',
  'mouthFrownLeft',
  'mouthFrownRight',
  'mouthFunnel',
  'mouthLeft',
  'mouthLowerDownLeft',
  'mouthLowerDownRight',
  'mouthPressLeft',
  'mouthPressRight',
  'mouthPucker',
  'mouthRight',
  'mouthRollLower',
  'mouthRollUpper',
  'mouthShrugLower',
  'mouthShrugUpper',
  'mouthSmileLeft',
  'mouthSmileRight',
  'mouthStretchLeft',
  'mouthStretchRight',
  'mouthUpperUpLeft',
  'mouthUpperUpRight',
  'noseSneerLeft',
  'noseSneerRight',
] as const;

/** Type for a valid blendshape name */
export type BlendshapeName = (typeof BLENDSHAPE_NAMES)[number];
