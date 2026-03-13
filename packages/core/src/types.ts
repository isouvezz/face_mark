// ============================================================
// Geometry primitives
// ============================================================

/** 3D point in normalized coordinates (0-1) */
export interface Point3D {
  x: number;
  y: number;
  z: number;
}

/** Normalized landmark from MediaPipe (same shape as NormalizedLandmark) */
export interface NormalizedLandmark extends Point3D {
  visibility?: number;
}

/** Face bounding box in normalized coordinates */
export interface FaceRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Single blendshape entry */
export interface BlendshapeEntry {
  categoryName: string;
  score: number;
}

// ============================================================
// Provider (ML engine abstraction)
// ============================================================

export interface ProviderConfig {
  /** Path to the model file (local or CDN URL) */
  modelPath: string;
  /** Path to the WASM fileset directory */
  wasmPath: string;
  /** Processing delegate: 'GPU' (default) or 'CPU' */
  delegate?: 'GPU' | 'CPU';
}

/**
 * FaceProvider is the abstraction over the ML engine.
 * Implementations run inside a Web Worker.
 * Core never imports a concrete provider — it's injected by the consumer.
 */
export interface FaceProvider {
  readonly name: string;
  initialize(config: ProviderConfig): Promise<void>;
  detect(frame: ImageBitmap, timestampMs: number): FrameFeatures;
  dispose(): void;
}

// ============================================================
// Frame data (Provider → Core)
// ============================================================

/** Raw per-frame output from the provider */
export interface FrameFeatures {
  /** Capture timestamp in milliseconds */
  ts: number;
  /** Detected face landmarks. Empty array = no face detected */
  landmarks: NormalizedLandmark[][];
  /** 52 ARKit-compatible blendshape scores per face */
  blendshapes?: BlendshapeEntry[][];
  /** Face bounding box */
  faceRect?: FaceRect;
  /** 4x4 facial transformation matrix (row-major) for head pose */
  transformMatrix?: Float32Array;
}

// ============================================================
// Analyzer (plugin interface)
// ============================================================

/**
 * Processing speed tier for multi-speed pipeline.
 *
 * Inspired by multi-tier processing architecture:
 * - 'high'   (20-30 fps) — fast-changing signals: EAR, blink, eye closure
 * - 'medium' (5-10 fps)  — moderate signals: head pose, gaze direction
 * - 'low'    (1-2 fps)   — slow/heavy analysis: expression, emotion, heavy ML models
 *
 * When unset, the analyzer runs at the engine's base fps (default: 5).
 */
export type AnalyzerSpeed = 'high' | 'medium' | 'low';

/**
 * Analyzer<TResult> defines the contract for all analysis plugins.
 *
 * Rules:
 * - analyze() must be side-effect free (no IO, no DOM, no network)
 * - Return null when analysis is not possible (e.g. no face detected)
 * - history provides a sliding window of past FrameFeatures via RingBuffer
 */
export interface Analyzer<TResult> {
  readonly name: string;
  readonly version: string;

  /**
   * Optional processing speed tier.
   * Controls how often this analyzer is invoked relative to the capture fps.
   * - 'high': every frame (1:1 with capture fps)
   * - 'medium': every Nth frame (default tier, matches engine fps)
   * - 'low': heavily decimated (e.g. every 5th-10th frame)
   * - undefined: runs at engine base fps (same as 'medium')
   */
  readonly speed?: AnalyzerSpeed;

  /** Receive calibration baseline. Called once after calibration completes. */
  onCalibrated?(baseline: CalibrationData): void;

  /** Analyze a single frame. Return null if analysis not possible. */
  analyze(features: FrameFeatures, history: RingBufferReadonly<FrameFeatures>): TResult | null;

  /** Reset internal state (e.g. on recalibration) */
  reset(): void;

  /** Clean up resources */
  dispose(): void;
}

/** Read-only view of RingBuffer, exposed to analyzers */
export interface RingBufferReadonly<T> {
  readonly length: number;
  readonly capacity: number;
  get(index: number): T | undefined;
  toArray(): T[];
  /** Get items within the last N milliseconds, using a timestamp extractor */
  getInWindow(windowMs: number, getTs: (item: T) => number): T[];
}

// ============================================================
// Calibration
// ============================================================

export interface CalibrationData {
  /** Baseline Eye Aspect Ratio (personal average with eyes open) */
  earBaseline: number;
  /** Baseline blinks per minute */
  blinkFrequencyBaseline: number;
  /** Baseline blink duration in milliseconds */
  blinkDurationBaseline: number;
  /** Baseline head pose */
  headPoseBaseline: HeadPose;
  /** Number of frames collected during calibration */
  collectedFrames: number;
  /** Total calibration duration in milliseconds */
  durationMs: number;
}

export interface HeadPose {
  /** Left-right rotation in degrees. Positive = looking right */
  yaw: number;
  /** Up-down rotation in degrees. Positive = looking up */
  pitch: number;
  /** Tilt rotation in degrees. Positive = tilting right */
  roll: number;
}

// ============================================================
// Analysis results
// ============================================================

export interface QualityResult {
  /** Whether this frame is usable for analysis */
  valid: boolean;
  /** Whether a face was detected */
  faceDetected: boolean;
  /** How frontal the face is (0-1, 1 = perfectly frontal) */
  frontalScore: number;
  /** Degree of face occlusion (0-1, 0 = no occlusion) */
  occlusionScore: number;
  /** Lighting quality (0-1, 1 = ideal lighting) */
  lightingScore: number;
  /** Overall confidence combining above metrics (0-1) */
  confidence: number;
}

export interface DrowsinessResult {
  /** Overall drowsiness score (0-100) */
  score: number;
  /** Percentage of eye closure in sliding window (0-1) */
  perclos: number;
  /** Blinks per minute */
  blinkRate: number;
  /** Average blink duration in milliseconds */
  blinkDurationMs: number;
  /** Current continuous eye closure duration in milliseconds */
  eyeClosureDurationMs: number;
  /** Whether user is currently yawning */
  yawning: boolean;
  /** Whether head nodding was detected */
  headNodding: boolean;
}

export interface AttentionResult {
  /** Overall attention score (0-100) */
  score: number;
  /** Ratio of off-screen gaze in sliding window (0-1) */
  gazeOffscreenRatio: number;
  /** Current head yaw in degrees */
  headYaw: number;
  /** Current head pitch in degrees */
  headPitch: number;
  /** Current head roll in degrees */
  headRoll: number;
  /** Whether frontal gaze is maintained above threshold */
  frontalMaintained: boolean;
}

export interface ExpressionResult {
  /** Smile intensity (0-1) */
  smile: number;
  /** Brow tension / frowning (0-1) */
  browTension: number;
  /** Mouth openness (0-1) */
  mouthOpen: number;
  /** Jaw clenching (0-1) */
  jawClench: number;
  /** Expression variability in sliding window */
  variance: number;
  /** Raw blendshape scores (filtered, values > 0.01 only) */
  blendshapes?: Record<string, number>;
}

/**
 * @experimental Reserved for plugin-human v2. Not implemented in current SDK.
 *
 * Emotion inference is disabled by default and must be explicitly opted-in.
 * EU AI Act Article 5(1)(f) prohibits emotion inference in workplace/education.
 * Ensure your use case qualifies for an exemption before enabling.
 */
export interface EmotionResult {
  /** Whether emotion analysis is enabled */
  enabled: boolean;
  /** Dominant emotion label */
  dominant?: string;
  /** Per-emotion scores */
  scores?: Record<string, number>;
}

/** Combined output emitted on every analyzed frame */
export interface FaceAnalysisResult {
  /** Frame timestamp in milliseconds */
  ts: number;
  /** Face quality assessment (always present) */
  quality: QualityResult;
  /** Drowsiness metrics (present if analyzer registered) */
  drowsiness?: DrowsinessResult;
  /** Attention metrics (present if analyzer registered) */
  attention?: AttentionResult;
  /** Expression signals (present if analyzer registered) */
  expression?: ExpressionResult;
  /**
   * @experimental Reserved for plugin-human v2. Not populated by any current analyzer.
   * See EmotionResult for EU AI Act compliance warnings.
   */
  emotion?: EmotionResult;
}

// ============================================================
// Engine configuration
// ============================================================

export type EngineState =
  | 'idle'
  | 'initializing'
  | 'calibrating'
  | 'running'
  | 'paused'
  | 'error';

export interface FaceMarkOptions {
  /** Provider configuration (model/wasm paths) */
  provider: ProviderConfig;
  /** Factory function to create the Web Worker (e.g. createMediaPipeWorker) */
  workerFactory: () => Worker;
  /** Analyzer instances to register */
  analyzers: Analyzer<unknown>[];
  /** Frames per second for capture (default: 5) */
  fps?: number;
  /** Calibration duration in seconds (default: 25) */
  calibrationSeconds?: number;
  /** Sliding window size in seconds (default: 60) */
  windowSizeSeconds?: number;
  /** Ring buffer capacity. Default: fps * windowSizeSeconds */
  bufferSize?: number;
  /** Skip remaining analyzers when quality.valid is false (default: true) */
  skipOnInvalidQuality?: boolean;
  /**
   * Override decimation factor per speed tier for the multi-speed pipeline.
   * Default: { high: 1, medium: 1, low: 5 }
   * E.g. { low: 10 } makes 'low'-speed analyzers run every 10th frame.
   */
  speedDecimation?: Partial<Record<AnalyzerSpeed, number>>;
}

// ============================================================
// Worker communication protocol
// ============================================================

export type WorkerMessage =
  | { type: 'init'; config: ProviderConfig }
  | { type: 'detect'; frame: ImageBitmap; ts: number }
  | { type: 'dispose' };

export type WorkerResponse =
  | { type: 'ready' }
  | { type: 'features'; data: SerializedFrameFeatures }
  | { type: 'error'; message: string; stack?: string };

/**
 * FrameFeatures with transformMatrix as number[] instead of Float32Array
 * because structured clone doesn't preserve typed array subtypes reliably.
 */
export interface SerializedFrameFeatures {
  ts: number;
  landmarks: NormalizedLandmark[][];
  blendshapes?: BlendshapeEntry[][];
  faceRect?: FaceRect;
  transformMatrix?: number[];
}

// ============================================================
// Event map
// ============================================================

export interface FaceMarkEventMap {
  result: FaceAnalysisResult;
  calibrated: CalibrationData;
  error: FaceMarkError;
  stateChange: EngineState;
}

export type FaceMarkEventName = keyof FaceMarkEventMap;

/** Structured error from the engine */
export interface FaceMarkError {
  code: FaceMarkErrorCode;
  message: string;
  cause?: unknown;
}

export type FaceMarkErrorCode =
  | 'PROVIDER_INIT_FAILED'
  | 'PROVIDER_DETECT_FAILED'
  | 'WORKER_CRASHED'
  | 'CAMERA_ACCESS_DENIED'
  | 'CAMERA_NOT_FOUND'
  | 'INVALID_SOURCE'
  | 'CALIBRATION_FAILED'
  | 'UNKNOWN';
