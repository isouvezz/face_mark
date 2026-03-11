// ============================================================
// Factory function to create a Web Worker from the worker entry point.
// Uses the inline worker pattern so bundlers (Rollup/Vite) can
// resolve and bundle the worker code automatically.
// ============================================================

/**
 * Creates a new Web Worker running the MediaPipe face detection provider.
 *
 * Usage:
 * ```ts
 * import { createMediaPipeWorker } from '@face-mark/provider-mediapipe';
 * const worker = createMediaPipeWorker();
 * ```
 */
export function createMediaPipeWorker(): Worker {
  return new Worker(
    new URL('./worker.mjs', import.meta.url),
    { type: 'module' },
  );
}
