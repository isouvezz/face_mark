// ============================================================
// MediaPipe FaceLandmarker configuration
// ============================================================

/** MediaPipe-specific provider configuration */
export interface MediaPipeConfig {
  /** Path to the face_landmarker model (.task file) */
  modelPath: string;
  /** Path to the MediaPipe WASM fileset directory */
  wasmPath: string;
  /** Processing delegate: GPU for WebGL acceleration, CPU for fallback */
  delegate: 'GPU' | 'CPU';
  /** Maximum number of faces to detect (always 1 for face-mark) */
  numFaces: number;
  /** Minimum confidence for face detection (0-1) */
  minFaceDetectionConfidence: number;
  /** Minimum confidence for face presence (0-1) */
  minFacePresenceConfidence: number;
  /** Minimum confidence for face tracking (0-1) */
  minTrackingConfidence: number;
  /** Whether to output 52 ARKit-compatible blendshape scores */
  outputFaceBlendshapes: boolean;
  /** Whether to output 4x4 facial transformation matrices */
  outputFacialTransformationMatrixes: boolean;
  /** Running mode — always 'VIDEO' for continuous frame processing */
  runningMode: 'VIDEO';
}

/** Sensible defaults for MediaPipe FaceLandmarker */
export const DEFAULT_MEDIAPIPE_CONFIG: MediaPipeConfig = {
  modelPath:
    'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
  wasmPath:
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm',
  delegate: 'GPU',
  numFaces: 1,
  minFaceDetectionConfidence: 0.5,
  minFacePresenceConfidence: 0.5,
  minTrackingConfidence: 0.5,
  outputFaceBlendshapes: true,
  outputFacialTransformationMatrixes: true,
  runningMode: 'VIDEO',
};
