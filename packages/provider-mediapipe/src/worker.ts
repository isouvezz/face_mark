// ============================================================
// Web Worker entry point for MediaPipe face detection
// Communicates with WorkerBridge in @face-mark/core via
// the WorkerMessage / WorkerResponse protocol.
// ============================================================

import type {
  WorkerMessage,
  WorkerResponse,
  SerializedFrameFeatures,
} from '@face-mark/core';
import { MediaPipeProvider } from './MediaPipeProvider.js';

const provider = new MediaPipeProvider();

/**
 * Serialize FrameFeatures for postMessage transport.
 * Float32Array → number[] for reliable structured-clone transfer.
 */
function serializeFeatures(
  features: ReturnType<MediaPipeProvider['detect']>,
): SerializedFrameFeatures {
  return {
    ts: features.ts,
    landmarks: features.landmarks,
    blendshapes: features.blendshapes,
    faceRect: features.faceRect,
    transformMatrix: features.transformMatrix
      ? Array.from(features.transformMatrix)
      : undefined,
  };
}

/**
 * Post a typed WorkerResponse back to the main thread.
 */
function reply(response: WorkerResponse): void {
  self.postMessage(response);
}

self.onmessage = async (event: MessageEvent<WorkerMessage>): Promise<void> => {
  const msg = event.data;

  try {
    switch (msg.type) {
      case 'init': {
        await provider.initialize(msg.config);
        reply({ type: 'ready' });
        break;
      }

      case 'detect': {
        const features = provider.detect(msg.frame, msg.ts);
        // Close the transferred ImageBitmap to free memory
        msg.frame.close();
        reply({ type: 'features', data: serializeFeatures(features) });
        break;
      }

      case 'dispose': {
        provider.dispose();
        break;
      }
    }
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    reply({
      type: 'error',
      message: error.message,
      stack: error.stack,
    });
  }
};
