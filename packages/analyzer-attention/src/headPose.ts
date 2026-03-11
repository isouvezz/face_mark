import type { HeadPose, NormalizedLandmark } from '@face-mark/core';
import { HEAD_POSE_INDICES } from '@face-mark/core';
import { toDegrees } from './math.js';

/**
 * Extract yaw/pitch/roll from a 4x4 transformation matrix (row-major Float32Array).
 * Uses ZYX Euler angle decomposition.
 */
export function extractHeadPoseFromMatrix(matrix: Float32Array): HeadPose {
  // Row-major 4x4 matrix indices:
  // [ m0  m1  m2  m3  ]
  // [ m4  m5  m6  m7  ]
  // [ m8  m9  m10 m11 ]
  // [ m12 m13 m14 m15 ]
  //
  // Rotation submatrix:
  // R = [ r00 r01 r02 ]   = [ m0  m1  m2  ]
  //     [ r10 r11 r12 ]     [ m4  m5  m6  ]
  //     [ r20 r21 r22 ]     [ m8  m9  m10 ]

  const r00 = matrix[0];
  const r01 = matrix[1];
  const r02 = matrix[2];
  const r10 = matrix[4];
  const r11 = matrix[5];
  const r12 = matrix[6];
  const r20 = matrix[8];
  const r21 = matrix[9];
  const r22 = matrix[10];

  // ZYX Euler angle decomposition:
  // pitch (X) = atan2(-r12, sqrt(r02^2 + r22^2))  -- but using r20 for standard form
  // yaw   (Y) = atan2(r20, sqrt(r21^2 + r22^2))   -- wait, let's use the standard form:
  //
  // For ZYX convention (Rz * Ry * Rx):
  //   yaw   (Y) = atan2(-r20, sqrt(r00^2 + r10^2))   -- or asin(r20) variant
  //   pitch (X) = atan2(r21, r22)
  //   roll  (Z) = atan2(r10, r00)
  //
  // Actually the standard ZYX decomposition:
  //   pitch (around X) = atan2(r21, r22)
  //   yaw   (around Y) = asin(-r20)   (clamped to avoid NaN)
  //   roll  (around Z) = atan2(r10, r00)

  const sy = -r20;
  const clampedSy = Math.max(-1, Math.min(1, sy));

  const yaw = toDegrees(Math.asin(clampedSy));
  const pitch = toDegrees(Math.atan2(r21, r22));
  const roll = toDegrees(Math.atan2(r10, r00));

  return { yaw, pitch, roll };
}

/**
 * Fallback: estimate head pose from landmarks when transformation matrix is not available.
 * Uses noseTip(1), forehead(10), chin(152), leftEar(234), rightEar(454).
 */
export function estimateHeadPoseFromLandmarks(landmarks: NormalizedLandmark[]): HeadPose {
  const noseTip = landmarks[HEAD_POSE_INDICES.noseTip];
  const forehead = landmarks[HEAD_POSE_INDICES.forehead];
  const chin = landmarks[HEAD_POSE_INDICES.chin];
  const leftEar = landmarks[HEAD_POSE_INDICES.leftEarTragion];
  const rightEar = landmarks[HEAD_POSE_INDICES.rightEarTragion];

  // Yaw: horizontal offset of nose relative to midpoint of ears
  const earMidX = (leftEar.x + rightEar.x) / 2;
  const earSpan = Math.abs(rightEar.x - leftEar.x);
  // Avoid division by zero
  const yawNormalized = earSpan > 0.001 ? (noseTip.x - earMidX) / (earSpan / 2) : 0;
  // Map to approximate degrees (ear span subtends roughly ±45°)
  const yaw = yawNormalized * 45;

  // Pitch: vertical position of nose relative to forehead-chin line
  const faceMidY = (forehead.y + chin.y) / 2;
  const faceHeight = Math.abs(chin.y - forehead.y);
  const pitchNormalized = faceHeight > 0.001 ? (noseTip.y - faceMidY) / (faceHeight / 2) : 0;
  // Map to approximate degrees (face height subtends roughly ±30°)
  const pitch = -pitchNormalized * 30;

  // Roll: angle between the two ears relative to horizontal
  const deltaY = rightEar.y - leftEar.y;
  const deltaX = rightEar.x - leftEar.x;
  const roll = toDegrees(Math.atan2(deltaY, deltaX));

  return { yaw, pitch, roll };
}
