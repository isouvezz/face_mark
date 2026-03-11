import React, { useRef, useEffect, useState } from 'react';

interface SetupPageProps {
  videoStream: MediaStream | null;
  cameraGranted: boolean;
  micGranted: boolean;
  error: string | null;
  onRequestPermissions: () => void;
  onStart: (questions: string[]) => void;
}

export function SetupPage({
  videoStream,
  cameraGranted,
  micGranted,
  error,
  onRequestPermissions,
  onStart,
}: SetupPageProps): React.JSX.Element {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [questionsText, setQuestionsText] = useState(
    '자기소개를 해주세요.\n지원 동기가 무엇인가요?\n본인의 강점과 약점을 말씀해 주세요.\n5년 후 자신의 모습을 어떻게 그리고 있나요?\n마지막으로 하고 싶은 말씀이 있나요?',
  );

  useEffect(() => {
    if (videoRef.current && videoStream) {
      videoRef.current.srcObject = videoStream;
      videoRef.current.play().catch(() => {});
    }
  }, [videoStream]);

  const canStart = cameraGranted && micGranted;
  const questions = questionsText
    .split('\n')
    .map((q) => q.trim())
    .filter((q) => q.length > 0);

  return (
    <div className="setup-page">
      <div>
        <div className="setup-preview">
          {videoStream ? (
            <video ref={videoRef} muted playsInline />
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                color: 'var(--text-muted)',
              }}
            >
              카메라 미리보기
            </div>
          )}
          <div className="overlay">
            <span className={`permission-badge ${cameraGranted ? 'granted' : 'pending'}`}>
              {cameraGranted ? '\u2713 카메라' : '\u25CB 카메라'}
            </span>
            <span className={`permission-badge ${micGranted ? 'granted' : 'pending'}`}>
              {micGranted ? '\u2713 마이크' : '\u25CB 마이크'}
            </span>
          </div>
        </div>

        {!canStart && (
          <div style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={onRequestPermissions}>
              카메라 / 마이크 권한 요청
            </button>
            {error && (
              <p style={{ color: 'var(--danger)', fontSize: 13, marginTop: 8 }}>
                {error}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="card setup-form">
        <h2 className="card-title">면접 질문 설정</h2>
        <label>질문 목록 (한 줄에 하나씩)</label>
        <textarea
          value={questionsText}
          onChange={(e) => setQuestionsText(e.target.value)}
          placeholder="자기소개를 해주세요.&#10;지원 동기가 무엇인가요?&#10;..."
        />
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
          {questions.length}개 질문 | 질문 없이 자유 연습도 가능합니다
        </p>

        <div className="setup-actions">
          <button
            className="btn btn-primary"
            disabled={!canStart}
            onClick={() => onStart(questions)}
          >
            연습 시작
          </button>
        </div>
      </div>
    </div>
  );
}
