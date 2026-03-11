import type {
  FrameFeatures,
  SerializedFrameFeatures,
  WorkerMessage,
  WorkerResponse,
} from './types.js';
import { workerCrashed } from './errors.js';
import type { FaceMarkError } from './types.js';

/**
 * Abstraction for Main ↔ Worker communication.
 * Handles message serialization, ImageBitmap transfer, and error detection.
 */
export class WorkerBridge {
  private worker: Worker | null;
  private messageHandler: ((response: WorkerResponse) => void) | null = null;
  private errorHandler: ((error: FaceMarkError) => void) | null = null;
  private disposed = false;

  constructor(worker: Worker | (() => Worker)) {
    this.worker = typeof worker === 'function' ? worker() : worker;
    this.setupListeners();
  }

  /** Send a message to the worker. ImageBitmap frames are transferred (zero-copy). */
  send(message: WorkerMessage): void {
    if (this.disposed || !this.worker) return;

    const transferables: Transferable[] = [];
    if (message.type === 'detect' && message.frame) {
      transferables.push(message.frame);
    }

    this.worker.postMessage(message, transferables);
  }

  /** Register a callback for worker responses */
  onMessage(callback: (response: WorkerResponse) => void): void {
    this.messageHandler = callback;
  }

  /** Register a callback for worker errors (crashes, unexpected termination) */
  onError(callback: (error: FaceMarkError) => void): void {
    this.errorHandler = callback;
  }

  /** Terminate the worker and clean up */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.worker) {
      try {
        this.send({ type: 'dispose' });
      } catch {
        // Worker may already be dead
      }
      this.worker.terminate();
      this.worker = null;
    }

    this.messageHandler = null;
    this.errorHandler = null;
  }

  // ─── Private ────────────────────────────────────────────

  private setupListeners(): void {
    if (!this.worker) return;

    this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      if (this.disposed) return;

      const response = event.data;

      // Convert serialized features back to FrameFeatures
      if (response.type === 'features') {
        response.data = this.deserializeFeatures(response.data);
      }

      this.messageHandler?.(response);
    };

    this.worker.onerror = (event: ErrorEvent) => {
      if (this.disposed) return;
      event.preventDefault();
      this.errorHandler?.(workerCrashed(event.message));
    };

    // messageerror fires when a message can't be deserialized
    this.worker.onmessageerror = () => {
      if (this.disposed) return;
      this.errorHandler?.(workerCrashed('Worker message deserialization failed'));
    };
  }

  /**
   * Convert SerializedFrameFeatures → FrameFeatures.
   * Restores transformMatrix from number[] to Float32Array.
   */
  private deserializeFeatures(
    serialized: SerializedFrameFeatures,
  ): SerializedFrameFeatures {
    // We mutate in-place since the object was just created from postMessage
    if (serialized.transformMatrix) {
      (serialized as unknown as FrameFeatures).transformMatrix =
        new Float32Array(serialized.transformMatrix);
    }
    return serialized;
  }
}
