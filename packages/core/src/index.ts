// Types
export type {
  // Geometry
  Point3D,
  NormalizedLandmark,
  FaceRect,
  BlendshapeEntry,

  // Provider
  ProviderConfig,
  FaceProvider,

  // Frame data
  FrameFeatures,
  SerializedFrameFeatures,

  // Analyzer
  Analyzer,
  AnalyzerSpeed,
  RingBufferReadonly,

  // Calibration
  CalibrationData,
  HeadPose,

  // Results
  QualityResult,
  DrowsinessResult,
  AttentionResult,
  ExpressionResult,
  EmotionResult,
  FaceAnalysisResult,

  // Engine
  EngineState,
  FaceMarkOptions,

  // Worker protocol
  WorkerMessage,
  WorkerResponse,

  // Events
  FaceMarkEventMap,
  FaceMarkEventName,
  FaceMarkError,
  FaceMarkErrorCode,
} from './types.js';

// Error factories
export {
  createError,
  providerInitFailed,
  providerDetectFailed,
  workerCrashed,
  cameraAccessDenied,
  cameraNotFound,
  invalidSource,
  calibrationFailed,
} from './errors.js';

// Constants
export * from './constants.js';

// Main engine
export { FaceMark } from './FaceMark.js';

// Internal modules
export { EventBus } from './EventBus.js';
export { RingBuffer } from './RingBuffer.js';
export { Calibrator } from './Calibrator.js';
export { WorkerBridge } from './WorkerBridge.js';
export { QualityGate } from './QualityGate.js';
export { AnalyzerRunner } from './AnalyzerRunner.js';
