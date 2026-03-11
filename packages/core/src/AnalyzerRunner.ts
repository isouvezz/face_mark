import type {
  Analyzer,
  FaceAnalysisResult,
  FrameFeatures,
  QualityResult,
  RingBufferReadonly,
} from './types.js';
import { QualityGate } from './QualityGate.js';

/**
 * Runs registered analyzers in sequence on each frame.
 * QualityGate always runs first; if quality is invalid and skipOnInvalidQuality
 * is true, remaining analyzers are skipped.
 */
export class AnalyzerRunner {
  private readonly qualityGate = new QualityGate();
  private readonly analyzers: Analyzer<unknown>[] = [];
  private readonly skipOnInvalidQuality: boolean;

  constructor(options?: { skipOnInvalidQuality?: boolean }) {
    this.skipOnInvalidQuality = options?.skipOnInvalidQuality ?? true;
  }

  /** Register an analyzer. Duplicate names are not checked (last wins). */
  register(analyzer: Analyzer<unknown>): void {
    this.analyzers.push(analyzer);
  }

  /**
   * Run all analyzers on a frame and produce a partial FaceAnalysisResult.
   * QualityGate always runs first. Other analyzers run in registration order.
   */
  run(
    features: FrameFeatures,
    history: RingBufferReadonly<FrameFeatures>,
  ): Partial<FaceAnalysisResult> {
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
      try {
        const analysisResult = analyzer.analyze(features, history);
        if (analysisResult !== null) {
          // Map analyzer result to the correct field by name
          (result as Record<string, unknown>)[analyzer.name] = analysisResult;
        }
      } catch {
        // Swallow individual analyzer errors to prevent one failing analyzer
        // from blocking others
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
    for (const analyzer of this.analyzers) {
      analyzer.reset();
    }
  }

  /** Dispose all analyzers */
  dispose(): void {
    this.qualityGate.dispose();
    for (const analyzer of this.analyzers) {
      analyzer.dispose();
    }
  }
}
