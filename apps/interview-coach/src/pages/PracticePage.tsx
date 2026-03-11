import React, { useRef, useEffect } from 'react';
import type { CoachState, CoachTick, InterviewQuestion } from '@face-mark/interview-coach';
import { SignalGauge } from '../components/SignalGauge.js';
import { AudioMeter } from '../components/AudioMeter.js';

interface PracticePageProps {
  videoStream: MediaStream;
  state: CoachState;
  tick: CoachTick | null;
  currentQuestion: InterviewQuestion | null;
  currentQuestionIndex: number;
  totalQuestions: number;
  elapsed: string;
  onNextQuestion: () => void;
  onEndSession: () => void;
  onPause: () => void;
  onResume: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

export function PracticePage({
  videoStream,
  state,
  tick,
  currentQuestion,
  currentQuestionIndex,
  totalQuestions,
  elapsed,
  onNextQuestion,
  onEndSession,
  onPause,
  onResume,
  videoRef,
}: PracticePageProps): React.JSX.Element {
  const internalVideoRef = useRef<HTMLVideoElement>(null);
  const ref = videoRef ?? internalVideoRef;

  useEffect(() => {
    if (ref.current && videoStream) {
      ref.current.srcObject = videoStream;
      ref.current.play().catch(() => {});
    }
  }, [videoStream, ref]);

  const face = tick?.face ?? null;
  const voice = tick?.voice ?? null;
  const isCalibrating = state === 'calibrating';

  // Extract signals
  const attentionScore = face?.attention?.score ?? 0;
  const smile = (face?.expression?.smile ?? 0) * 100;
  const browTension = (face?.expression?.browTension ?? 0) * 100;
  const volume = voice?.volume ?? 0;
  const speakingRatio = (voice?.speakingRatio ?? 0) * 100;
  const pitchStability = voice ? (1 - (voice.pitchVariance ?? 0)) * 100 : 0;

  return (
    <div className="practice-page">
      <div className="practice-video-area">
        <video ref={ref} muted playsInline />
        <AudioMeter volume={volume} />
        {isCalibrating && (
          <div className="calibration-overlay">
            <div className="spinner" />
            <p>캘리브레이션 중...</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              카메라를 자연스럽게 바라봐 주세요
            </p>
          </div>
        )}

        {currentQuestion && (
          <div className="question-bar">
            <div>
              <div className="question-meta">
                질문 {currentQuestionIndex + 1} / {totalQuestions}
              </div>
              <div className="question-text">{currentQuestion.text}</div>
            </div>
            <button className="btn btn-secondary" onClick={onNextQuestion}>
              다음 질문
            </button>
          </div>
        )}

        {!currentQuestion && totalQuestions === 0 && state === 'practicing' && (
          <div className="question-bar">
            <div className="question-text">자유 연습 모드</div>
          </div>
        )}
      </div>

      <div className="dashboard">
        <div className="timer">{elapsed}</div>

        <div className="gauge-grid">
          <SignalGauge label="시선 유지" value={attentionScore} max={100} />
          <SignalGauge label="미소" value={smile} max={100} unit="%" />
          <SignalGauge
            label="이마 긴장"
            value={browTension}
            max={100}
            unit="%"
            color={browTension > 40 ? 'var(--warning)' : 'var(--success)'}
          />
          <SignalGauge
            label="음성 크기"
            value={volume * 1000}
            max={300}
            decimals={0}
          />
          <SignalGauge label="발화 비율" value={speakingRatio} max={100} unit="%" />
          <SignalGauge label="음성 안정" value={pitchStability} max={100} />
        </div>

        {voice && voice.currentSilenceMs > 2000 && (
          <div
            style={{
              padding: '8px 12px',
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 13,
              color: 'var(--warning)',
            }}
          >
            침묵 {(voice.currentSilenceMs / 1000).toFixed(1)}초 경과
          </div>
        )}

        <div className="practice-controls">
          <button className="btn btn-danger" onClick={onEndSession}>
            연습 종료
          </button>
        </div>
      </div>
    </div>
  );
}
