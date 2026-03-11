import { describe, it, expect } from 'vitest';
import { Calibrator } from '../src/Calibrator.js';
import {
  createMockFrameFeatures,
  createMockLandmarks,
  createEmptyFrameFeatures,
} from './fixtures.js';

/**
 * Generate a sequence of FrameFeatures with incrementing timestamps.
 */
function generateFrames(
  count: number,
  intervalMs: number,
  startTs = 0,
  earValue = 0.3,
) {
  const frames = [];
  for (let i = 0; i < count; i++) {
    const landmarks = createMockLandmarks(earValue);
    frames.push(
      createMockFrameFeatures({
        ts: startTs + i * intervalMs,
        landmarks: [landmarks],
      }),
    );
  }
  return frames;
}

describe('Calibrator', () => {
  it('start + addFrame: collects frames', () => {
    const cal = new Calibrator();
    cal.start(1000);

    // Add frames that don't exceed the duration
    const frames = generateFrames(3, 200, 0);
    for (const f of frames) {
      cal.addFrame(f);
    }

    // Not yet complete (elapsed = 400ms < 1000ms)
    expect(cal.isComplete).toBe(false);
  });

  it('isComplete: true after duration elapsed', () => {
    const cal = new Calibrator();
    cal.start(500);

    const frames = generateFrames(5, 200, 0);
    for (const f of frames) {
      cal.addFrame(f);
    }

    // Last frame ts = 800, first frame ts = 0, elapsed = 800 >= 500
    expect(cal.isComplete).toBe(true);
  });

  it('getResult: returns CalibrationData with correct earBaseline', () => {
    const cal = new Calibrator();
    cal.start(500);

    const earValue = 0.3;
    const frames = generateFrames(5, 200, 0, earValue);
    for (const f of frames) {
      cal.addFrame(f);
    }

    const result = cal.getResult();
    expect(result).not.toBeNull();
    expect(result!.earBaseline).toBeGreaterThan(0);
    // Calibration finalizes when elapsed >= 500ms.
    // Frames: ts=0,200,400,600. At ts=600, elapsed=600>=500, finalize triggers.
    // Frame at ts=800 is ignored (complete=true).
    expect(result!.collectedFrames).toBe(4);
    expect(result!.durationMs).toBe(600);
    expect(result!.headPoseBaseline).toBeDefined();
    expect(result!.headPoseBaseline.yaw).toBeDefined();
    expect(result!.headPoseBaseline.pitch).toBeDefined();
    expect(result!.headPoseBaseline.roll).toBeDefined();
  });

  it('getResult: null when no valid frames (no face detected)', () => {
    const cal = new Calibrator();
    cal.start(500);

    // Add frames with no face
    for (let i = 0; i < 5; i++) {
      cal.addFrame(createEmptyFrameFeatures(i * 200));
    }

    const result = cal.getResult();
    expect(result).toBeNull();
  });

  it('getResult: null when not started', () => {
    const cal = new Calibrator();
    expect(cal.getResult()).toBeNull();
  });

  it('reset: clears state', () => {
    const cal = new Calibrator();
    cal.start(500);

    const frames = generateFrames(5, 200, 0);
    for (const f of frames) {
      cal.addFrame(f);
    }
    expect(cal.isComplete).toBe(true);
    expect(cal.getResult()).not.toBeNull();

    cal.reset();

    expect(cal.isComplete).toBe(false);
    expect(cal.getResult()).toBeNull();
  });

  it('addFrame after complete: ignores new frames', () => {
    const cal = new Calibrator();
    cal.start(500);

    const frames = generateFrames(5, 200, 0);
    for (const f of frames) {
      cal.addFrame(f);
    }
    expect(cal.isComplete).toBe(true);

    const result1 = cal.getResult();

    // Adding more frames should be ignored
    cal.addFrame(createMockFrameFeatures({ ts: 9999 }));
    const result2 = cal.getResult();

    expect(result1).toEqual(result2);
  });

  it('addFrame without start: ignores frames', () => {
    const cal = new Calibrator();
    cal.addFrame(createMockFrameFeatures({ ts: 100 }));
    expect(cal.isComplete).toBe(false);
    expect(cal.getResult()).toBeNull();
  });
});
