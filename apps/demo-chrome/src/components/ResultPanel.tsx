import type { FaceAnalysisResult } from '@face-mark/core';

interface ResultPanelProps {
  result: FaceAnalysisResult | null;
}

function getColorForDrowsiness(value: number): string {
  if (value < 30) return '#3fb950';
  if (value < 60) return '#d29922';
  return '#f85149';
}

function getColorForAttention(value: number): string {
  if (value >= 60) return '#3fb950';
  if (value >= 30) return '#d29922';
  return '#f85149';
}

function getColorForNormalized(value: number): string {
  // Generic 0-1 scale, higher = more intense
  if (value < 0.3) return '#3fb950';
  if (value < 0.6) return '#d29922';
  return '#f85149';
}

function ProgressBar({ value, max = 100, color }: { value: number; max?: number; color: string }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="progress-bar-track">
      <div className="progress-bar-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

function IndicatorDot({ active, color = '#3fb950' }: { active: boolean; color?: string }) {
  return (
    <span
      className="indicator-dot"
      style={{ background: active ? color : '#484f58' }}
    />
  );
}

export function ResultPanel({ result }: ResultPanelProps) {
  if (!result) {
    return (
      <>
        <div className="result-card">
          <h3>Quality</h3>
          <div className="no-data">Waiting for data...</div>
        </div>
        <div className="result-card">
          <h3>Drowsiness</h3>
          <div className="no-data">Waiting for data...</div>
        </div>
        <div className="result-card">
          <h3>Attention</h3>
          <div className="no-data">Waiting for data...</div>
        </div>
        <div className="result-card">
          <h3>Expression</h3>
          <div className="no-data">Waiting for data...</div>
        </div>
      </>
    );
  }

  const { quality, drowsiness, attention, expression } = result;

  return (
    <>
      {/* Quality */}
      <div className="result-card">
        <h3>Quality</h3>
        <div className="result-row">
          <span className="result-label">
            <IndicatorDot active={quality.faceDetected} />
            Face Detected
          </span>
          <span className="result-value">{quality.faceDetected ? 'Yes' : 'No'}</span>
        </div>
        <div className="result-row">
          <span className="result-label">Confidence</span>
          <ProgressBar value={quality.confidence} max={1} color="#58a6ff" />
          <span className="result-value">{(quality.confidence * 100).toFixed(0)}%</span>
        </div>
        <div className="result-row">
          <span className="result-label">Frontal</span>
          <ProgressBar value={quality.frontalScore} max={1} color="#58a6ff" />
          <span className="result-value">{(quality.frontalScore * 100).toFixed(0)}%</span>
        </div>
        <div className="result-row">
          <span className="result-label">Lighting</span>
          <ProgressBar value={quality.lightingScore} max={1} color="#58a6ff" />
          <span className="result-value">{(quality.lightingScore * 100).toFixed(0)}%</span>
        </div>
      </div>

      {/* Drowsiness */}
      <div className="result-card">
        <h3>Drowsiness</h3>
        {drowsiness ? (
          <>
            <div className="result-row">
              <span className="result-label">Score</span>
              <ProgressBar value={drowsiness.score} max={100} color={getColorForDrowsiness(drowsiness.score)} />
              <span className="result-value" style={{ color: getColorForDrowsiness(drowsiness.score) }}>
                {drowsiness.score.toFixed(0)}
              </span>
            </div>
            <div className="result-row">
              <span className="result-label">PERCLOS</span>
              <ProgressBar value={drowsiness.perclos} max={1} color={getColorForNormalized(drowsiness.perclos)} />
              <span className="result-value">{(drowsiness.perclos * 100).toFixed(1)}%</span>
            </div>
            <div className="result-row">
              <span className="result-label">Blink Rate</span>
              <span className="result-value">{drowsiness.blinkRate.toFixed(1)}/min</span>
            </div>
            <div className="result-row">
              <span className="result-label">Blink Dur.</span>
              <span className="result-value">{drowsiness.blinkDurationMs.toFixed(0)}ms</span>
            </div>
            <div className="result-row">
              <span className="result-label">
                <IndicatorDot active={drowsiness.yawning} color="#d29922" />
                Yawning
              </span>
              <span className="result-value">{drowsiness.yawning ? 'Yes' : 'No'}</span>
            </div>
            <div className="result-row">
              <span className="result-label">
                <IndicatorDot active={drowsiness.headNodding} color="#f85149" />
                Head Nod
              </span>
              <span className="result-value">{drowsiness.headNodding ? 'Yes' : 'No'}</span>
            </div>
          </>
        ) : (
          <div className="no-data">No analyzer registered</div>
        )}
      </div>

      {/* Attention */}
      <div className="result-card">
        <h3>Attention</h3>
        {attention ? (
          <>
            <div className="result-row">
              <span className="result-label">Score</span>
              <ProgressBar value={attention.score} max={100} color={getColorForAttention(attention.score)} />
              <span className="result-value" style={{ color: getColorForAttention(attention.score) }}>
                {attention.score.toFixed(0)}
              </span>
            </div>
            <div className="result-row">
              <span className="result-label">Off-screen</span>
              <ProgressBar value={attention.gazeOffscreenRatio} max={1} color={getColorForNormalized(attention.gazeOffscreenRatio)} />
              <span className="result-value">{(attention.gazeOffscreenRatio * 100).toFixed(1)}%</span>
            </div>
            <div className="result-row">
              <span className="result-label">Yaw</span>
              <span className="result-value">{attention.headYaw.toFixed(1)}&deg;</span>
            </div>
            <div className="result-row">
              <span className="result-label">Pitch</span>
              <span className="result-value">{attention.headPitch.toFixed(1)}&deg;</span>
            </div>
            <div className="result-row">
              <span className="result-label">
                <IndicatorDot active={attention.frontalMaintained} />
                Frontal
              </span>
              <span className="result-value">{attention.frontalMaintained ? 'Maintained' : 'Lost'}</span>
            </div>
          </>
        ) : (
          <div className="no-data">No analyzer registered</div>
        )}
      </div>

      {/* Expression */}
      <div className="result-card">
        <h3>Expression</h3>
        {expression ? (
          <>
            <div className="result-row">
              <span className="result-label">Smile</span>
              <ProgressBar value={expression.smile} max={1} color="#58a6ff" />
              <span className="result-value">{(expression.smile * 100).toFixed(0)}%</span>
            </div>
            <div className="result-row">
              <span className="result-label">Brow Tension</span>
              <ProgressBar value={expression.browTension} max={1} color="#d29922" />
              <span className="result-value">{(expression.browTension * 100).toFixed(0)}%</span>
            </div>
            <div className="result-row">
              <span className="result-label">Mouth Open</span>
              <ProgressBar value={expression.mouthOpen} max={1} color="#58a6ff" />
              <span className="result-value">{(expression.mouthOpen * 100).toFixed(0)}%</span>
            </div>
            <div className="result-row">
              <span className="result-label">Jaw Clench</span>
              <ProgressBar value={expression.jawClench} max={1} color="#d29922" />
              <span className="result-value">{(expression.jawClench * 100).toFixed(0)}%</span>
            </div>
            <div className="result-row">
              <span className="result-label">Variance</span>
              <span className="result-value">{expression.variance.toFixed(3)}</span>
            </div>
          </>
        ) : (
          <div className="no-data">No analyzer registered</div>
        )}
      </div>
    </>
  );
}
