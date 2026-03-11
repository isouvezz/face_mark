import { useCallback, useEffect, useRef, useState } from 'react';
import type { EngineState, FaceAnalysisResult, CalibrationData, FaceMarkError } from '@face-mark/core';
import { FaceMark } from '@face-mark/core';
import { createMediaPipeWorker } from '@face-mark/provider-mediapipe';
import { DrowsinessAnalyzer } from '@face-mark/analyzer-drowsiness';
import { AttentionAnalyzer } from '@face-mark/analyzer-attention';
import { ExpressionAnalyzer } from '@face-mark/analyzer-expression';
import { VideoPanel, type VideoPanelHandle } from './components/VideoPanel';
import { ResultPanel } from './components/ResultPanel';
import { StatusBar } from './components/StatusBar';

export function App() {
  const videoPanelRef = useRef<VideoPanelHandle>(null);
  const engineRef = useRef<FaceMark | null>(null);

  const [state, setState] = useState<EngineState>('idle');
  const [result, setResult] = useState<FaceAnalysisResult | null>(null);
  const [calibration, setCalibration] = useState<CalibrationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);

  // FPS tracking
  const frameTimesRef = useRef<number[]>([]);

  const updateFps = useCallback(() => {
    const now = performance.now();
    frameTimesRef.current.push(now);
    // Keep only frames from the last second
    const cutoff = now - 1000;
    frameTimesRef.current = frameTimesRef.current.filter((t) => t > cutoff);
    setFps(frameTimesRef.current.length);
  }, []);

  const handleStart = useCallback(async () => {
    const videoEl = videoPanelRef.current?.getVideoElement();
    if (!videoEl) {
      setError('Camera not ready. Please wait for camera access.');
      return;
    }

    try {
      setError(null);

      const engine = new FaceMark({
        provider: {
          modelPath: '/models/face_landmarker.task',
          wasmPath: '/wasm/mediapipe/',
        },
        workerFactory: createMediaPipeWorker,
        analyzers: [
          new DrowsinessAnalyzer(),
          new AttentionAnalyzer(),
          new ExpressionAnalyzer(),
        ],
      });

      engine.on('result', (r: FaceAnalysisResult) => {
        setResult(r);
        updateFps();
      });

      engine.on('stateChange', (s: EngineState) => {
        setState(s);
      });

      engine.on('calibrated', (data: CalibrationData) => {
        setCalibration(data);
      });

      engine.on('error', (err: FaceMarkError) => {
        setError(`[${err.code}] ${err.message}`);
      });

      engineRef.current = engine;
      await engine.start(videoEl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(`Failed to start: ${msg}`);
    }
  }, [updateFps]);

  const handleStop = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.destroy();
      engineRef.current = null;
    }
    setState('idle');
    setResult(null);
    setCalibration(null);
    setFps(0);
    frameTimesRef.current = [];
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      engineRef.current?.destroy();
    };
  }, []);

  const isRunning = state === 'running' || state === 'calibrating' || state === 'initializing';

  return (
    <div className="app">
      {/* Top bar */}
      <header className="top-bar">
        <h1>face-mark Demo</h1>
        <div className="top-bar-actions">
          <button
            className="btn btn-primary"
            onClick={handleStart}
            disabled={isRunning}
          >
            Start
          </button>
          <button
            className="btn btn-danger"
            onClick={handleStop}
            disabled={state === 'idle'}
          >
            Stop
          </button>
        </div>
      </header>

      {/* Main content */}
      <div className="main-content">
        <div className="video-section">
          <VideoPanel ref={videoPanelRef} />
        </div>
        <div className="results-section">
          <ResultPanel result={result} />
        </div>
      </div>

      {/* Status bar */}
      <StatusBar
        state={state}
        fps={fps}
        calibration={calibration}
        error={error}
      />
    </div>
  );
}
