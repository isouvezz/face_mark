import type { FaceMarkError, FaceMarkErrorCode } from './types.js';

export function createError(
  code: FaceMarkErrorCode,
  message: string,
  cause?: unknown,
): FaceMarkError {
  return { code, message, cause };
}

export function providerInitFailed(cause?: unknown): FaceMarkError {
  return createError(
    'PROVIDER_INIT_FAILED',
    'Failed to initialize the face detection provider.',
    cause,
  );
}

export function providerDetectFailed(cause?: unknown): FaceMarkError {
  return createError(
    'PROVIDER_DETECT_FAILED',
    'Face detection failed during frame processing.',
    cause,
  );
}

export function workerCrashed(cause?: unknown): FaceMarkError {
  return createError(
    'WORKER_CRASHED',
    'The detection worker terminated unexpectedly.',
    cause,
  );
}

export function cameraAccessDenied(cause?: unknown): FaceMarkError {
  return createError(
    'CAMERA_ACCESS_DENIED',
    'Camera access was denied by the user or browser.',
    cause,
  );
}

export function cameraNotFound(): FaceMarkError {
  return createError(
    'CAMERA_NOT_FOUND',
    'No camera device was found.',
  );
}

export function invalidSource(): FaceMarkError {
  return createError(
    'INVALID_SOURCE',
    'Source must be an HTMLVideoElement or MediaStream.',
  );
}

export function calibrationFailed(cause?: unknown): FaceMarkError {
  return createError(
    'CALIBRATION_FAILED',
    'Calibration could not be completed. Ensure face is visible.',
    cause,
  );
}
