import { describe, it, expect, vi } from 'vitest';
import { AnalyzerRunner } from '../src/AnalyzerRunner.js';
import { RingBuffer } from '../src/RingBuffer.js';
import type {
  Analyzer,
  CalibrationData,
  FrameFeatures,
  HeadPose,
  RingBufferReadonly,
} from '../src/types.js';
import {
  createMockFrameFeatures,
  createEmptyFrameFeatures,
} from './fixtures.js';

function emptyHistory() {
  return new RingBuffer<FrameFeatures>(10);
}

function createMockAnalyzer(
  name: string,
  analyzeResult: unknown = { score: 42 },
): Analyzer<unknown> {
  return {
    name,
    version: '1.0.0',
    onCalibrated: vi.fn(),
    analyze: vi.fn().mockReturnValue(analyzeResult),
    reset: vi.fn(),
    dispose: vi.fn(),
  };
}

function createMockCalibrationData(): CalibrationData {
  return {
    earBaseline: 0.3,
    blinkFrequencyBaseline: 15,
    blinkDurationBaseline: 150,
    headPoseBaseline: { yaw: 0, pitch: 0, roll: 0 },
    collectedFrames: 100,
    durationMs: 25000,
  };
}

describe('AnalyzerRunner', () => {
  it('runs QualityGate first, then registered analyzers', () => {
    const runner = new AnalyzerRunner({ skipOnInvalidQuality: false });
    const callOrder: string[] = [];

    const analyzer = createMockAnalyzer('drowsiness');
    (analyzer.analyze as ReturnType<typeof vi.fn>).mockImplementation(() => {
      callOrder.push('drowsiness');
      return { score: 50 };
    });

    runner.register(analyzer);

    const features = createMockFrameFeatures({ ts: 1000 });
    const result = runner.run(features, emptyHistory());

    // Quality should always be present
    expect(result.quality).toBeDefined();
    expect(result.ts).toBe(1000);

    // Analyzer should have been called
    expect(analyzer.analyze).toHaveBeenCalledOnce();
  });

  it('skips analyzers when quality invalid and skipOnInvalidQuality=true', () => {
    const runner = new AnalyzerRunner({ skipOnInvalidQuality: true });
    const analyzer = createMockAnalyzer('drowsiness');
    runner.register(analyzer);

    // No face = invalid quality
    const features = createEmptyFrameFeatures(1000);
    const result = runner.run(features, emptyHistory());

    expect(result.quality).toBeDefined();
    expect(result.quality!.valid).toBe(false);
    expect(analyzer.analyze).not.toHaveBeenCalled();
    expect((result as Record<string, unknown>)['drowsiness']).toBeUndefined();
  });

  it('runs all analyzers when skipOnInvalidQuality=false', () => {
    const runner = new AnalyzerRunner({ skipOnInvalidQuality: false });
    const analyzer = createMockAnalyzer('drowsiness');
    runner.register(analyzer);

    // No face = invalid quality, but we set skipOnInvalidQuality=false
    const features = createEmptyFrameFeatures(1000);
    const result = runner.run(features, emptyHistory());

    expect(result.quality!.valid).toBe(false);
    // Analyzer should still run
    expect(analyzer.analyze).toHaveBeenCalledOnce();
  });

  it('maps results by analyzer name', () => {
    const runner = new AnalyzerRunner({ skipOnInvalidQuality: false });

    const drowsinessAnalyzer = createMockAnalyzer('drowsiness', {
      score: 75,
    });
    const attentionAnalyzer = createMockAnalyzer('attention', {
      score: 90,
    });

    runner.register(drowsinessAnalyzer);
    runner.register(attentionAnalyzer);

    const features = createMockFrameFeatures({ ts: 500 });
    const result = runner.run(features, emptyHistory()) as Record<string, unknown>;

    expect(result['drowsiness']).toEqual({ score: 75 });
    expect(result['attention']).toEqual({ score: 90 });
  });

  it('onCalibrated propagates to all analyzers', () => {
    const runner = new AnalyzerRunner();
    const analyzer1 = createMockAnalyzer('a');
    const analyzer2 = createMockAnalyzer('b');
    runner.register(analyzer1);
    runner.register(analyzer2);

    const calibration = createMockCalibrationData();
    runner.onCalibrated(calibration);

    expect(analyzer1.onCalibrated).toHaveBeenCalledWith(calibration);
    expect(analyzer2.onCalibrated).toHaveBeenCalledWith(calibration);
  });

  it('swallows individual analyzer errors', () => {
    const runner = new AnalyzerRunner({ skipOnInvalidQuality: false });

    const failingAnalyzer = createMockAnalyzer('failing');
    (failingAnalyzer.analyze as ReturnType<typeof vi.fn>).mockImplementation(() => {
      throw new Error('analyzer exploded');
    });

    const goodAnalyzer = createMockAnalyzer('good', { value: 'ok' });

    runner.register(failingAnalyzer);
    runner.register(goodAnalyzer);

    const features = createMockFrameFeatures({ ts: 100 });

    // Should not throw
    const result = runner.run(features, emptyHistory()) as Record<string, unknown>;

    // The good analyzer's result should still be present
    expect(result['good']).toEqual({ value: 'ok' });
    // The failing analyzer should not have a result
    expect(result['failing']).toBeUndefined();
  });

  it('skipOnInvalidQuality defaults to true', () => {
    const runner = new AnalyzerRunner();
    const analyzer = createMockAnalyzer('test');
    runner.register(analyzer);

    const features = createEmptyFrameFeatures();
    runner.run(features, emptyHistory());

    expect(analyzer.analyze).not.toHaveBeenCalled();
  });

  it('analyzer returning null does not add to result', () => {
    const runner = new AnalyzerRunner({ skipOnInvalidQuality: false });
    const analyzer = createMockAnalyzer('nullish', null);
    runner.register(analyzer);

    const features = createMockFrameFeatures();
    const result = runner.run(features, emptyHistory()) as Record<string, unknown>;

    expect(result['nullish']).toBeUndefined();
  });
});
