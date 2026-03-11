// Re-export relevant types from @face-mark/core for convenience
export type {
  // Engine
  EngineState,
  FaceMarkOptions,

  // Results
  FaceAnalysisResult,
  QualityResult,
  DrowsinessResult,
  AttentionResult,
  ExpressionResult,
  EmotionResult,

  // Calibration
  CalibrationData,
  HeadPose,

  // Events
  FaceMarkEventMap,
  FaceMarkEventName,
  FaceMarkError,
  FaceMarkErrorCode,

  // Geometry
  Point3D,
  NormalizedLandmark,
  FaceRect,
  BlendshapeEntry,
} from '@face-mark/core';
