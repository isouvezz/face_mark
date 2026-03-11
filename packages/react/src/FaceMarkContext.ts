import { createContext } from 'react';
import type { FaceMark, EngineState, FaceAnalysisResult, CalibrationData } from '@face-mark/core';

export interface FaceMarkContextValue {
  engine: FaceMark | null;
  state: EngineState;
  isCalibrated: boolean;
  latestResult: FaceAnalysisResult | null;
  calibrationData: CalibrationData | null;
}

export const FaceMarkContext = createContext<FaceMarkContextValue | null>(null);
