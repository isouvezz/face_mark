import React, { useRef, useState, useCallback, useMemo } from 'react';
import { DrowsinessAnalyzer } from '@face-mark/analyzer-drowsiness';
import { AttentionAnalyzer } from '@face-mark/analyzer-attention';
import { ExpressionAnalyzer } from '@face-mark/analyzer-expression';
import { createMediaPipeWorker } from '@face-mark/provider-mediapipe';
import type { SessionConfig, InterviewQuestion } from '@face-mark/interview-coach';
import { useInterviewCoach } from './hooks/useInterviewCoach.js';
import { useMediaStream } from './hooks/useMediaStream.js';
import { useTimer } from './hooks/useTimer.js';
import { SetupPage } from './pages/SetupPage.js';
import { PracticePage } from './pages/PracticePage.js';
import { ReviewPage } from './pages/ReviewPage.js';

type Page = 'setup' | 'practice' | 'review';

function buildConfig(questions: InterviewQuestion[]): SessionConfig {
  return {
    faceMarkOptions: {
      provider: {
        modelPath: '/models/face_landmarker.task',
        wasmPath: '/wasm/',
      },
      workerFactory: createMediaPipeWorker,
      analyzers: [
        new DrowsinessAnalyzer(),
        new AttentionAnalyzer(),
        new ExpressionAnalyzer(),
      ],
      fps: 5,
      calibrationSeconds: 15, // Shorter for practice sessions
    },
    voiceConfig: {
      analysisIntervalMs: 200,
      pauseThresholdMs: 2000,
    },
    questions,
    timelineBucketSeconds: 1,
  };
}

export function App(): React.JSX.Element {
  const [page, setPage] = useState<Page>('setup');
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);

  const config = useMemo(() => buildConfig(questions), [questions]);

  const media = useMediaStream();
  const timer = useTimer();
  const coach = useInterviewCoach(config);

  const handleStart = useCallback(
    async (questionTexts: string[]) => {
      const qs: InterviewQuestion[] = questionTexts.map((text, i) => ({
        id: `q-${i}`,
        text,
      }));
      setQuestions(qs);
      setPage('practice');

      // Wait a tick for video ref to be available
      await new Promise((r) => requestAnimationFrame(r));

      if (videoRef.current && media.videoStream && media.audioStream) {
        timer.start();
        await coach.start(videoRef.current, media.audioStream);
      }
    },
    [media.videoStream, media.audioStream, coach, timer],
  );

  const handleEndSession = useCallback(() => {
    timer.stop();
    coach.endSession();
    setPage('review');
  }, [coach, timer]);

  const handleRestart = useCallback(() => {
    coach.destroy();
    timer.reset();
    setPage('setup');
  }, [coach, timer]);

  return (
    <div className="app-container">
      <header className="app-header">
        <div>
          <h1>면접 연습 코치</h1>
          <div className="subtitle">
            물리적 신호 기반 자기 연습 도구 &middot; face-mark SDK
          </div>
        </div>
        {page === 'practice' && (
          <div className="timer" style={{ fontSize: 20, fontWeight: 600 }}>
            {timer.formatted}
          </div>
        )}
      </header>

      {page === 'setup' && (
        <SetupPage
          videoStream={media.videoStream}
          cameraGranted={media.cameraGranted}
          micGranted={media.micGranted}
          error={media.error}
          onRequestPermissions={media.requestPermissions}
          onStart={handleStart}
        />
      )}

      {page === 'practice' && media.videoStream && (
        <PracticePage
          videoStream={media.videoStream}
          state={coach.state}
          tick={coach.latestTick}
          currentQuestion={coach.currentQuestion}
          currentQuestionIndex={coach.currentQuestionIndex}
          totalQuestions={questions.length}
          elapsed={timer.formatted}
          onNextQuestion={coach.nextQuestion}
          onEndSession={handleEndSession}
          onPause={coach.pause}
          onResume={coach.resume}
          videoRef={videoRef}
        />
      )}

      {page === 'review' && coach.summary && (
        <ReviewPage summary={coach.summary} onRestart={handleRestart} />
      )}
    </div>
  );
}
