import { describe, it, expect } from 'vitest';
import { BlinkDetector } from '../src/blink.js';

describe('BlinkDetector', () => {
  const THRESHOLD = 0.2;

  it('detects a normal blink (EAR drops then rises within 100-500ms)', () => {
    const detector = new BlinkDetector(THRESHOLD);

    // Eyes open
    detector.update(0.3, 0);
    // Eyes close
    detector.update(0.1, 100);
    // Eyes open after 200ms (normal blink duration)
    detector.update(0.3, 300);

    const blinks = detector.getBlinksInWindow(60_000, 300);
    expect(blinks).toHaveLength(1);
    expect(blinks[0].durationMs).toBe(200);
    expect(blinks[0].startTs).toBe(100);
    expect(blinks[0].endTs).toBe(300);
  });

  it('filters noise: closures shorter than 80ms are not recorded', () => {
    const detector = new BlinkDetector(THRESHOLD);

    // Eyes open
    detector.update(0.3, 0);
    // Eyes close briefly
    detector.update(0.1, 100);
    // Eyes open after only 50ms (too short)
    detector.update(0.3, 150);

    const blinks = detector.getBlinksInWindow(60_000, 150);
    expect(blinks).toHaveLength(0);
  });

  it('does not count extended closures (> 500ms) as blinks', () => {
    const detector = new BlinkDetector(THRESHOLD);

    detector.update(0.3, 0);
    // Eyes close
    detector.update(0.1, 100);
    // Eyes open after 600ms (extended closure)
    detector.update(0.3, 700);

    const blinks = detector.getBlinksInWindow(60_000, 700);
    expect(blinks).toHaveLength(0);
  });

  it('getBlinkRate returns correct blinks/min', () => {
    const detector = new BlinkDetector(THRESHOLD);

    // Simulate 3 blinks in 30 seconds
    let ts = 0;
    for (let i = 0; i < 3; i++) {
      detector.update(0.3, ts);
      ts += 100;
      detector.update(0.1, ts);      // close
      ts += 150;
      detector.update(0.3, ts);      // open after 150ms
      ts += 9750;                     // wait ~10 seconds
    }

    // 3 blinks in a 60-second window at current ts
    const rate = detector.getBlinkRate(60_000, ts);
    // 3 blinks / 1 minute = 3 blinks/min
    expect(rate).toBeCloseTo(3, 0);
  });

  it('getCurrentClosureDuration returns 0 when eyes are open', () => {
    const detector = new BlinkDetector(THRESHOLD);
    detector.update(0.3, 1000);
    expect(detector.getCurrentClosureDuration(1000)).toBe(0);
  });

  it('getCurrentClosureDuration returns duration when eyes are closed', () => {
    const detector = new BlinkDetector(THRESHOLD);
    detector.update(0.3, 0);
    detector.update(0.1, 100);  // eyes close at 100
    expect(detector.getCurrentClosureDuration(350)).toBe(250);
  });

  it('isEyesClosed reflects current state', () => {
    const detector = new BlinkDetector(THRESHOLD);
    detector.update(0.3, 0);
    expect(detector.isEyesClosed).toBe(false);
    detector.update(0.1, 100);
    expect(detector.isEyesClosed).toBe(true);
    detector.update(0.3, 300);
    expect(detector.isEyesClosed).toBe(false);
  });
});
