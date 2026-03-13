import type {
  Analyzer,
  AnalyzerSpeed,
  FaceAnalysisResult,
  FrameFeatures,
  QualityResult,
  RingBufferReadonly,
} from './types.js';
import { QualityGate } from './QualityGate.js';

/**
 * Default decimation factors for each speed tier.
 * These define how often an analyzer runs relative to the capture loop:
 * - high: every frame (decimation = 1)
 * - medium: every frame at base fps (decimation = 1, since engine fps IS the medium tier)
 * - low: every 5th frame (decimation = 5, e.g. 5fps → ~1fps effective)
 *
 * Consumers can override via AnalyzerRunnerOptions.speedDecimation.
 */
const DEFAULT_SPEED_DECIMATION: Record<AnalyzerSpeed, number> = {
  high: 1,
  medium: 1,
  low: 5,
};

export interface AnalyzerRunnerOptions {
  skipOnInvalidQuality?: boolean;
  /**
   * Override decimation factor per speed tier.
   * E.g. { low: 10 } makes 'low' analyzers run every 10th frame.
   */
  speedDecimation?: Partial<Record<AnalyzerSpeed, number>>;
}

/**
 * Runs registered analyzers in sequence on each frame.
 *
 * Supports multi-speed pipeline: analyzers can declare a `speed` tier
 * ('high' | 'medium' | 'low') to control their invocation frequency.
 * This allows heavy analyzers (expression, emotion, ML models) to run
 * at reduced fps while fast-changing signals (EAR, blink) run every frame.
 *
 * QualityGate always runs first; if quality is invalid and skipOnInvalidQuality
 * is true, remaining analyzers are skipped.
 */
export class AnalyzerRunner {
  private readonly qualityGate = new QualityGate();
  private readonly analyzers: Analyzer<unknown>[] = [];
  private readonly skipOnInvalidQuality: boolean;
  private readonly speedDecimation: Record<AnalyzerSpeed, number>;

  /** Frame counter for decimation. Resets on reset(). */
  private frameCount = 0;

  /** Cache last result per analyzer name for decimated frames. */
  private readonly lastResults = new Map<string, unknown>();

  constructor(options?: AnalyzerRunnerOptions) {
    this.skipOnInvalidQuality = options?.skipOnInvalidQuality ?? true;
    this.speedDecimation = {
      ...DEFAULT_SPEED_DECIMATION,
      ...options?.speedDecimation,
    };
  }

  /** Register an analyzer. Duplicate names are not checked (last wins). */
  register(analyzer: Analyzer<unknown>): void {
    this.analyzers.push(analyzer);
  }

  /**
   * Run all analyzers on a frame and produce a partial FaceAnalysisResult.
   * QualityGate always runs first. Other analyzers run in registration order.
   *
   * Analyzers with a `speed` tier are decimated: they only execute every N-th
   * frame (determined by speedDecimation). On skipped frames, the last cached
   * result is reused to keep the output shape stable.
   */
  run(
    features: FrameFeatures,
    history: RingBufferReadonly<FrameFeatures>,
  ): Partial<FaceAnalysisResult> {
    this.frameCount++;

    const result: Partial<FaceAnalysisResult> = {
      ts: features.ts,
    };

    // QualityGate always runs first
    const quality = this.qualityGate.analyze(features, history);
    result.quality = quality as QualityResult;

    // If quality is invalid and skipOnInvalidQuality is enabled, skip remaining
    if (!quality.valid && this.skipOnInvalidQuality) {
      return result;
    }

    // Run remaining analyzers in registration order
    for (const analyzer of this.analyzers) {
      const speed = analyzer.speed ?? 'medium';
      const decimation = this.speedDecimation[speed];

      // Check if this analyzer should run on this frame
      const shouldRun = this.frameCount % decimation === 0;

      if (shouldRun) {
        try {
          const analysisResult = analyzer.analyze(features, history);
          if (analysisResult !== null) {
            (result as Record<string, unknown>)[analyzer.name] = analysisResult;
            this.lastResults.set(analyzer.name, analysisResult);
          }
        } catch {
          // Swallow individual analyzer errors to prevent one failing analyzer
          // from blocking others
        }
      } else {
        // Reuse last cached result for decimated frames
        const cached = this.lastResults.get(analyzer.name);
        if (cached !== undefined) {
          (result as Record<string, unknown>)[analyzer.name] = cached;
        }
      }
    }

    return result;
  }

  /** Notify all analyzers of calibration data */
  onCalibrated(baseline: import('./types.js').CalibrationData): void {
    this.qualityGate.onCalibrated(baseline);
    for (const analyzer of this.analyzers) {
      analyzer.onCalibrated?.(baseline);
    }
  }

  /** Reset all analyzers */
  reset(): void {
    this.qualityGate.reset();
    this.frameCount = 0;
    this.lastResults.clear();
    for (const analyzer of this.analyzers) {
      analyzer.reset();
    }
  }

  /** Dispose all analyzers */
  dispose(): void {
    this.qualityGate.dispose();
    this.lastResults.clear();
    for (const analyzer of this.analyzers) {
      analyzer.dispose();
    }
  }
}
