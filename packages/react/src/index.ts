// Context
export { FaceMarkContext } from './FaceMarkContext.js';
export type { FaceMarkContextValue } from './FaceMarkContext.js';

// Provider
export { FaceMarkProvider } from './FaceMarkProvider.js';
export type { FaceMarkProviderProps } from './FaceMarkProvider.js';

// Hooks
export { useFaceMark } from './useFaceMark.js';
export type { UseFaceMarkReturn } from './useFaceMark.js';
export { useFaceResult } from './useFaceResult.js';
export { useFaceEvent } from './useFaceEvent.js';

// Types (re-exported from core)
export type {
  EngineState,
  FaceMarkOptions,
  FaceAnalysisResult,
  QualityResult,
  DrowsinessResult,
  AttentionResult,
  ExpressionResult,
  EmotionResult,
  CalibrationData,
  HeadPose,
  FaceMarkEventMap,
  FaceMarkEventName,
  FaceMarkError,
  FaceMarkErrorCode,
  Point3D,
  NormalizedLandmark,
  FaceRect,
  BlendshapeEntry,
} from './types.js';
