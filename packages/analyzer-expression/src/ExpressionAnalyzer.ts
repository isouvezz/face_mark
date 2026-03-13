import {
  BLENDSHAPE_NOISE_FLOOR,
  DEFAULT_WINDOW_SIZE_SECONDS,
} from '@face-mark/core';
import type {
  Analyzer,
  ExpressionResult,
  FrameFeatures,
  RingBufferReadonly,
} from '@face-mark/core';
import {
  blendshapesToMap,
  extractExpressionFeatures,
  type ExpressionFeatures,
} from './features.js';
import { calculateExpressionVariance } from './variance.js';

/** Internal history entry pairing features with a timestamp */
interface HistoryEntry {
  ts: number;
  features: ExpressionFeatures;
}

/** History window duration in milliseconds (60 seconds) */
const HISTORY_WINDOW_MS = DEFAULT_WINDOW_SIZE_SECONDS * 1000;

/**
 * ExpressionAnalyzer measures physical facial expression signals.
 *
 * It outputs smile intensity, brow tension, mouth openness, jaw clenching,
 * expression variance, and filtered raw blendshapes.
 *
 * This analyzer does NOT output emotion labels (no "happy", "sad", etc.).
 * No calibration is needed.
 */
export class ExpressionAnalyzer implements Analyzer<ExpressionResult> {
  readonly name = 'expression' as const;
  readonly version = '1.0.0' as const;

  /** Internal sliding window of expression features */
  private history: HistoryEntry[] = [];

  /**
   * Analyze a single frame and produce expression measurements.
   *
   * Note: This analyzer maintains its own internal history of derived
   * ExpressionFeatures rather than using the core RingBuffer<FrameFeatures>.
   * This avoids recomputing blendshape extraction for every frame in the
   * window on each call — the derived features are cached as they arrive.
   *
   * @returns ExpressionResult or null if blendshapes are unavailable
   */
  analyze(
    features: FrameFeatures,
    _history: RingBufferReadonly<FrameFeatures>,
  ): ExpressionResult | null {
    // Bail out if no blendshapes are available
    const blendshapeArrays = features.blendshapes;
    if (!blendshapeArrays || blendshapeArrays.length === 0) {
      return null;
    }

    // Use the first detected face's blendshapes
    const rawEntries = blendshapeArrays[0];
    if (!rawEntries || rawEntries.length === 0) {
      return null;
    }

    // Convert to map and extract high-level features
    const blendshapeMap = blendshapesToMap(rawEntries);
    const expressionFeatures = extractExpressionFeatures(blendshapeMap);

    // Add to internal history and prune old entries
    this.history.push({ ts: features.ts, features: expressionFeatures });
    this.pruneHistory(features.ts);

    // Calculate expression variance over the history window
    const historyFeatures = this.history.map((entry) => entry.features);
    const variance = calculateExpressionVariance(historyFeatures);

    // Filter raw blendshapes: only include values above the noise floor
    const filteredBlendshapes: Record<string, number> = {};
    for (const [name, score] of Object.entries(blendshapeMap)) {
      if (score > BLENDSHAPE_NOISE_FLOOR) {
        filteredBlendshapes[name] = score;
      }
    }

    return {
      smile: expressionFeatures.smile,
      browTension: expressionFeatures.browTension,
      mouthOpen: expressionFeatures.mouthOpen,
      jawClench: expressionFeatures.jawClench,
      variance,
      blendshapes:
        Object.keys(filteredBlendshapes).length > 0
          ? filteredBlendshapes
          : undefined,
    };
  }

  /**
   * Reset internal state.
   */
  reset(): void {
    this.history = [];
  }

  /**
   * Clean up resources.
   */
  dispose(): void {
    this.history = [];
  }

  /**
   * Remove history entries older than the 60-second window.
   */
  private pruneHistory(currentTs: number): void {
    const cutoff = currentTs - HISTORY_WINDOW_MS;
    // Find the first index that is within the window
    let firstValid = 0;
    while (
      firstValid < this.history.length &&
      this.history[firstValid].ts < cutoff
    ) {
      firstValid++;
    }
    if (firstValid > 0) {
      this.history = this.history.slice(firstValid);
    }
  }
}
