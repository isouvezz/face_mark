// ============================================================
// MediaPipeProvider — FaceProvider implementation using
// @mediapipe/tasks-vision FaceLandmarker
// ============================================================

import type {
  FaceProvider,
  ProviderConfig,
  FrameFeatures,
  NormalizedLandmark,
  BlendshapeEntry,
} from '@face-mark/core';
import { DEFAULT_MEDIAPIPE_CONFIG } from './config.js';
import type { MediaPipeConfig } from './config.js';

// Static import — avoids webpack chunk splitting in worker contexts.
// Rollup marks this as external so the face-mark bundle is unaffected.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import * as vision from '@mediapipe/tasks-vision';

// ============================================================
// Minimal type declarations for @mediapipe/tasks-vision
// The package is a peerDependency and may not ship .d.ts files.
// We declare only what we actually use.
// ============================================================

/** Resolved WASM fileset from FilesetResolver */
interface VisionFileset {
  wasmLoaderPath: string;
  wasmBinaryPath: string;
}

/** A single landmark from MediaPipe */
interface MPLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

/** A single blendshape category from MediaPipe */
interface MPCategory {
  categoryName: string;
  score: number;
}

/** Classification list wrapper */
interface MPClassifications {
  categories: MPCategory[];
}

/** Matrix wrapper — MediaPipe returns { data: Float32Array } */
interface MPMatrix {
  data: Float32Array;
}

/** Result from FaceLandmarker.detectForVideo() */
interface FaceLandmarkerResult {
  faceLandmarks: MPLandmark[][];
  faceBlendshapes: MPClassifications[];
  facialTransformationMatrixes: MPMatrix[];
}

/** FaceLandmarker instance */
interface FaceLandmarkerInstance {
  detectForVideo(image: ImageBitmap, timestampMs: number): FaceLandmarkerResult;
  close(): void;
}

/** FaceLandmarker static factory */
interface FaceLandmarkerStatic {
  createFromOptions(
    fileset: VisionFileset,
    options: Record<string, unknown>,
  ): Promise<FaceLandmarkerInstance>;
}

/** FilesetResolver static methods */
interface FilesetResolverStatic {
  forVisionTasks(wasmPath: string): Promise<VisionFileset>;
}

export class MediaPipeProvider implements FaceProvider {
  readonly name = 'mediapipe' as const;

  private landmarker: FaceLandmarkerInstance | null = null;

  async initialize(config: ProviderConfig): Promise<void> {
    const FilesetResolver = (vision as any).FilesetResolver as FilesetResolverStatic;
    const FaceLandmarker = (vision as any).FaceLandmarker as FaceLandmarkerStatic;

    const mpConfig: MediaPipeConfig = {
      ...DEFAULT_MEDIAPIPE_CONFIG,
      modelPath: config.modelPath,
      wasmPath: config.wasmPath,
      delegate: config.delegate ?? DEFAULT_MEDIAPIPE_CONFIG.delegate,
    };

    const fileset = await FilesetResolver.forVisionTasks(mpConfig.wasmPath);

    this.landmarker = await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: mpConfig.modelPath,
        delegate: mpConfig.delegate,
      },
      numFaces: mpConfig.numFaces,
      runningMode: mpConfig.runningMode,
      outputFaceBlendshapes: mpConfig.outputFaceBlendshapes,
      outputFacialTransformationMatrixes: mpConfig.outputFacialTransformationMatrixes,
      minFaceDetectionConfidence: mpConfig.minFaceDetectionConfidence,
      minFacePresenceConfidence: mpConfig.minFacePresenceConfidence,
      minTrackingConfidence: mpConfig.minTrackingConfidence,
    });
  }

  detect(frame: ImageBitmap, timestampMs: number): FrameFeatures {
    if (!this.landmarker) {
      throw new Error('MediaPipeProvider has not been initialized. Call initialize() first.');
    }

    const result = this.landmarker.detectForVideo(frame, timestampMs);

    // Map MediaPipe landmarks → NormalizedLandmark[][]
    const landmarks: NormalizedLandmark[][] = result.faceLandmarks.map(
      (face) =>
        face.map((lm) => ({
          x: lm.x,
          y: lm.y,
          z: lm.z,
          ...(lm.visibility != null ? { visibility: lm.visibility } : {}),
        })),
    );

    // Map MediaPipe blendshapes → BlendshapeEntry[][]
    const blendshapes: BlendshapeEntry[][] | undefined =
      result.faceBlendshapes.length > 0
        ? result.faceBlendshapes.map((classification) =>
            classification.categories.map((cat) => ({
              categoryName: cat.categoryName,
              score: cat.score,
            })),
          )
        : undefined;

    // Extract the first 4x4 facial transformation matrix
    const transformMatrix: Float32Array | undefined =
      result.facialTransformationMatrixes.length > 0
        ? result.facialTransformationMatrixes[0].data
        : undefined;

    return {
      ts: timestampMs,
      landmarks,
      blendshapes,
      transformMatrix,
    };
  }

  dispose(): void {
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
  }
}
