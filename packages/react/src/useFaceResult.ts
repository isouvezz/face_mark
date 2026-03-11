import { useContext, useRef } from 'react';
import type { FaceAnalysisResult } from '@face-mark/core';
import { FaceMarkContext } from './FaceMarkContext.js';

/**
 * Hook for subscribing to face analysis results.
 *
 * Without a selector, returns the full FaceAnalysisResult (re-renders every frame).
 * With a selector, only re-renders when the selected value changes (shallow compare via Object.is).
 *
 * @example
 * ```tsx
 * // Full result — re-renders every ~200ms
 * const result = useFaceResult();
 *
 * // Selected value — only re-renders when drowsiness score changes
 * const score = useFaceResult((r) => r?.drowsiness?.score ?? 0);
 * ```
 */
export function useFaceResult(): FaceAnalysisResult | null;
export function useFaceResult<T>(selector: (result: FaceAnalysisResult | null) => T): T;
export function useFaceResult<T>(
  selector?: (result: FaceAnalysisResult | null) => T,
): FaceAnalysisResult | null | T {
  const ctx = useContext(FaceMarkContext);

  if (ctx === null) {
    throw new Error(
      'useFaceResult must be used within a <FaceMarkProvider>. ' +
      'Wrap your component tree with <FaceMarkProvider config={...}>.',
    );
  }

  const previousSelectedRef = useRef<T | undefined>(undefined);

  if (!selector) {
    return ctx.latestResult;
  }

  const selected = selector(ctx.latestResult);

  // Only return a new reference when the selected value actually changes
  if (Object.is(previousSelectedRef.current, selected)) {
    return previousSelectedRef.current as T;
  }

  previousSelectedRef.current = selected;
  return selected;
}
