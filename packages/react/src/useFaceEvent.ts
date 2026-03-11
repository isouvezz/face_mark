import { useContext, useEffect, useRef } from 'react';
import type { FaceMarkEventName, FaceMarkEventMap } from '@face-mark/core';
import { FaceMarkContext } from './FaceMarkContext.js';

/**
 * Hook for subscribing to specific FaceMark events.
 *
 * Uses a stable callback reference pattern to avoid re-subscribing
 * on every render while always calling the latest callback.
 *
 * @example
 * ```tsx
 * useFaceEvent('error', (error) => {
 *   console.error('FaceMark error:', error.message);
 * });
 *
 * useFaceEvent('calibrated', (data) => {
 *   console.log('Calibration complete:', data);
 * });
 * ```
 */
export function useFaceEvent<K extends FaceMarkEventName>(
  event: K,
  callback: (data: FaceMarkEventMap[K]) => void,
): void {
  const ctx = useContext(FaceMarkContext);

  if (ctx === null) {
    throw new Error(
      'useFaceEvent must be used within a <FaceMarkProvider>. ' +
      'Wrap your component tree with <FaceMarkProvider config={...}>.',
    );
  }

  const callbackRef = useRef(callback);

  // Keep the ref current without triggering re-subscription
  useEffect(() => {
    callbackRef.current = callback;
  });

  useEffect(() => {
    const engine = ctx.engine;
    if (!engine) return;

    const handler = (data: FaceMarkEventMap[K]): void => {
      callbackRef.current(data);
    };

    engine.on(event, handler);

    return () => {
      engine.off(event, handler);
    };
  }, [ctx.engine, event]);
}
