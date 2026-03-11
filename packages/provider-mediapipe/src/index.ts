// @face-mark/provider-mediapipe
// MediaPipe Face Landmarker provider for face-mark

// Provider
export { MediaPipeProvider } from './MediaPipeProvider.js';

// Worker factory
export { createMediaPipeWorker } from './createMediaPipeWorker.js';

// Configuration
export type { MediaPipeConfig } from './config.js';
export { DEFAULT_MEDIAPIPE_CONFIG } from './config.js';

// Landmark indices (re-exports from core + MediaPipe-specific)
export {
  LEFT_EYE_INDICES,
  RIGHT_EYE_INDICES,
  MOUTH_INDICES,
  HEAD_POSE_INDICES,
  FACE_OVAL_INDICES,
  LEFT_IRIS_INDICES,
  RIGHT_IRIS_INDICES,
  NOSE_INDICES,
  LEFT_EYEBROW_INDICES,
  RIGHT_EYEBROW_INDICES,
  UPPER_LIP_INDICES,
  LOWER_LIP_INDICES,
} from './landmarks.js';

// Blendshape constants
export { BLENDSHAPE_NAMES } from './landmarks.js';
export type { BlendshapeName } from './landmarks.js';
