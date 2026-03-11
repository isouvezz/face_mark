import React, { useState } from 'react';
import type { SessionSummary, QuestionSummary } from '@face-mark/interview-coach';
import { TimelineChart } from '../components/TimelineChart.js';
import { FeedbackCardComponent } from '../components/FeedbackCard.js';

interface ReviewPageProps {
  summary: SessionSummary;
  onRestart: () => void;
}

export function ReviewPage({ summary, onRestart }: ReviewPageProps): React.JSX.Element {
  const [selectedQuestion, setSelectedQuestion] = useState<string | null>(null);
  const { overallMetrics, questionSummaries, timeline, feedback, totalDurationMs } = summary;

  const totalMinutes = Math.floor(totalDurationMs / 60000);
  const totalSeconds = Math.floor((totalDurationMs % 60000) / 1000);

  // Prepare question boundaries for timeline
  const questionBoundaries = questionSummaries.map((qs, i) => {
    const firstEntry = timeline.find((e) => e.questionId === qs.questionId);
    return {
      ts: firstEntry?.ts ?? 0,
      label: `Q${i + 1}`,
    };
  });

  // Which feedback to show
  const activeFeedback = selectedQuestion
    ? questionSummaries.find((q) => q.questionId === selectedQuestion)?.feedback ?? []
    : feedback;

  return (
    <div className="review-page">
      <div className="card">
        <h2 className="card-title">세션 요약</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
          총 연습 시간: {totalMinutes}분 {totalSeconds}초
          {questionSummaries.length > 0 && ` | ${questionSummaries.length}개 질문`}
        </p>

        <div className="metrics-grid">
          <MetricCard
            label="시선 유지"
            value={Math.round(overallMetrics.avgAttentionScore)}
            unit="/100"
          />
          <MetricCard
            label="미소"
            value={Math.round(overallMetrics.avgSmile * 100)}
            unit="%"
          />
          <MetricCard
            label="이마 긴장"
            value={Math.round(overallMetrics.avgBrowTension * 100)}
            unit="%"
          />
          <MetricCard
            label="평균 볼륨"
            value={Math.round(overallMetrics.avgVolume * 1000)}
            unit=""
          />
          <MetricCard
            label="볼륨 일관성"
            value={Math.round(overallMetrics.volumeConsistency * 100)}
            unit="%"
          />
          <MetricCard
            label="발화 비율"
            value={Math.round(overallMetrics.avgSpeakingRatio * 100)}
            unit="%"
          />
          <MetricCard
            label="평균 음높이"
            value={Math.round(overallMetrics.avgPitchHz)}
            unit="Hz"
          />
          <MetricCard
            label="긴 침묵"
            value={overallMetrics.totalLongPauses}
            unit="회"
          />
        </div>
      </div>

      <div>
        <h2 className="card-title">타임라인</h2>
        <TimelineChart entries={timeline} questionBoundaries={questionBoundaries} />
      </div>

      {questionSummaries.length > 0 && (
        <div>
          <h2 className="card-title">질문별 분석</h2>
          <div className="question-tabs">
            <button
              className={`question-tab ${selectedQuestion === null ? 'active' : ''}`}
              onClick={() => setSelectedQuestion(null)}
            >
              전체
            </button>
            {questionSummaries.map((qs, i) => (
              <button
                key={qs.questionId}
                className={`question-tab ${selectedQuestion === qs.questionId ? 'active' : ''}`}
                onClick={() => setSelectedQuestion(qs.questionId)}
              >
                Q{i + 1}
              </button>
            ))}
          </div>

          {selectedQuestion && (
            <QuestionDetail
              question={questionSummaries.find((q) => q.questionId === selectedQuestion)!}
            />
          )}
        </div>
      )}

      <div>
        <h2 className="card-title">피드백</h2>
        {activeFeedback.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>특이 사항이 감지되지 않았습니다.</p>
        ) : (
          <div className="feedback-list">
            {activeFeedback.map((item, i) => (
              <FeedbackCardComponent key={i} item={item} />
            ))}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 12 }}>
        <button className="btn btn-primary" onClick={onRestart}>
          다시 연습하기
        </button>
      </div>

      <div className="legal-notice">
        이 도구는 물리적 신호만 측정합니다. 면접 품질, 성격, 감정을 평가하지 않습니다.
        <br />
        모든 데이터는 브라우저에서만 처리되며, 서버로 전송되지 않습니다.
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  unit,
}: {
  label: string;
  value: number;
  unit: string;
}): React.JSX.Element {
  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value">
        {value}
        <span className="metric-unit">{unit}</span>
      </div>
    </div>
  );
}

function QuestionDetail({ question }: { question: QuestionSummary }): React.JSX.Element {
  const durationSec = Math.round(question.durationMs / 1000);

  return (
    <div className="card" style={{ marginTop: 12 }}>
      <p style={{ fontWeight: 500, marginBottom: 12 }}>{question.questionText}</p>
      <div className="metrics-grid">
        <MetricCard label="답변 시간" value={durationSec} unit="초" />
        <MetricCard label="시선 유지" value={Math.round(question.avgAttentionScore)} unit="/100" />
        <MetricCard label="발화 비율" value={Math.round(question.avgSpeakingRatio * 100)} unit="%" />
        <MetricCard label="긴 침묵" value={question.longPauseCount} unit="회" />
      </div>
    </div>
  );
}
