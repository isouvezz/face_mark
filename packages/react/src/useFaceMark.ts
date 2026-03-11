import { useContext, useCallback } from 'react';
import type { EngineState } from '@face-mark/core';
import { FaceMarkContext } from './FaceMarkContext.js';

export interface UseFaceMarkReturn {
  state: EngineState;
  isCalibrated: boolean;
  start: (source: HTMLVideoElement | MediaStream) => Promise<void>;
  pause: () => void;
  resume: () => void;
  destroy: () => void;
}

export function useFaceMark(): UseFaceMarkReturn {
  const ctx = useContext(FaceMarkContext);

  if (ctx === null) {
    throw new Error(
      'useFaceMark must be used within a <FaceMarkProvider>. ' +
      'Wrap your component tree with <FaceMarkProvider config={...}>.',
    );
  }

  const start = useCallback(
    async (source: HTMLVideoElement | MediaStream): Promise<void> => {
      if (!ctx.engine) {
        throw new Error('FaceMark engine is not initialized.');
      }
      await ctx.engine.start(source);
    },
    [ctx.engine],
  );

  const pause = useCallback((): void => {
    ctx.engine?.pause();
  }, [ctx.engine]);

  const resume = useCallback((): void => {
    ctx.engine?.resume();
  }, [ctx.engine]);

  const destroy = useCallback((): void => {
    ctx.engine?.destroy();
  }, [ctx.engine]);

  return {
    state: ctx.state,
    isCalibrated: ctx.isCalibrated,
    start,
    pause,
    resume,
    destroy,
  };
}
