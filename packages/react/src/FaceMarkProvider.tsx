import { useEffect, useRef, useState, useMemo } from 'react';
import { FaceMark } from '@face-mark/core';
import type { EngineState, FaceAnalysisResult, CalibrationData, FaceMarkOptions } from '@face-mark/core';
import { FaceMarkContext } from './FaceMarkContext.js';
import type { FaceMarkContextValue } from './FaceMarkContext.js';

export interface FaceMarkProviderProps {
  config: FaceMarkOptions;
  children: React.ReactNode;
}

export function FaceMarkProvider({ config, children }: FaceMarkProviderProps): React.JSX.Element {
  const engineRef = useRef<FaceMark | null>(null);
  const rafIdRef = useRef<number>(0);
  const pendingResultRef = useRef<FaceAnalysisResult | null>(null);

  const [state, setState] = useState<EngineState>('idle');
  const [isCalibrated, setIsCalibrated] = useState(false);
  const [latestResult, setLatestResult] = useState<FaceAnalysisResult | null>(null);
  const [calibrationData, setCalibrationData] = useState<CalibrationData | null>(null);

  useEffect(() => {
    // SSR guard
    if (typeof window === 'undefined') return;

    const engine = new FaceMark(config);
    engineRef.current = engine;

    // Subscribe to events
    const handleResult = (result: FaceAnalysisResult): void => {
      // Throttle updates via requestAnimationFrame to avoid excessive re-renders
      pendingResultRef.current = result;
      if (rafIdRef.current === 0) {
        rafIdRef.current = requestAnimationFrame(() => {
          rafIdRef.current = 0;
          if (pendingResultRef.current) {
            setLatestResult(pendingResultRef.current);
          }
        });
      }
    };

    const handleStateChange = (newState: EngineState): void => {
      setState(newState);
    };

    const handleCalibrated = (data: CalibrationData): void => {
      setIsCalibrated(true);
      setCalibrationData(data);
    };

    const handleError = (): void => {
      // Error state is already handled via stateChange event.
      // Consumers can use useFaceEvent('error', ...) for error details.
    };

    engine.on('result', handleResult);
    engine.on('stateChange', handleStateChange);
    engine.on('calibrated', handleCalibrated);
    engine.on('error', handleError);

    return () => {
      // Cancel any pending rAF
      if (rafIdRef.current !== 0) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }

      // Unsubscribe and destroy
      engine.off('result', handleResult);
      engine.off('stateChange', handleStateChange);
      engine.off('calibrated', handleCalibrated);
      engine.off('error', handleError);

      engine.destroy();
      engineRef.current = null;

      // Reset state for StrictMode re-mount
      setState('idle');
      setIsCalibrated(false);
      setLatestResult(null);
      setCalibrationData(null);
      pendingResultRef.current = null;
    };
    // config is intentionally not reactive — engine is created once on mount.
    // Consumers should remount the provider to change config.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const contextValue = useMemo<FaceMarkContextValue>(
    () => ({
      engine: engineRef.current,
      state,
      isCalibrated,
      latestResult,
      calibrationData,
    }),
    [state, isCalibrated, latestResult, calibrationData],
  );

  return (
    <FaceMarkContext.Provider value={contextValue}>
      {children}
    </FaceMarkContext.Provider>
  );
}
