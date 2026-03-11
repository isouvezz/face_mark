import type { EngineState, CalibrationData } from '@face-mark/core';

interface StatusBarProps {
  state: EngineState;
  fps: number;
  calibration: CalibrationData | null;
  error: string | null;
}

const STATE_LABELS: Record<EngineState, string> = {
  idle: 'Idle',
  initializing: 'Initializing...',
  calibrating: 'Calibrating...',
  running: 'Running',
  paused: 'Paused',
  error: 'Error',
};

export function StatusBar({ state, fps, calibration, error }: StatusBarProps) {
  return (
    <div className="status-bar">
      <div className="status-item">
        <span className={`status-dot ${state}`} />
        <span>{STATE_LABELS[state]}</span>
      </div>

      <div className="status-item">
        <span>FPS:</span>
        <span>{fps.toFixed(1)}</span>
      </div>

      <div className="status-item">
        <span>Calibration:</span>
        <span>
          {calibration
            ? `Done (${calibration.collectedFrames} frames, ${(calibration.durationMs / 1000).toFixed(1)}s)`
            : state === 'calibrating'
              ? 'In progress...'
              : 'Not started'}
        </span>
      </div>

      {error && (
        <div className="status-item" style={{ color: '#f85149', marginLeft: 'auto' }}>
          {error}
        </div>
      )}
    </div>
  );
}
