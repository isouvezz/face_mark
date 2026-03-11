import type {
  TimelineEntry,
  SessionSummary,
  OverallMetrics,
  QuestionSummary,
  FeedbackItem,
} from './types.js';
import type { QuestionManager } from './QuestionManager.js';
import { generateFeedback } from './feedback.js';

/**
 * Generate a session summary from timeline entries and question records.
 */
export function generateSessionSummary(
  timeline: TimelineEntry[],
  questionManager: QuestionManager,
  totalDurationMs: number,
): SessionSummary {
  const overallMetrics = computeOverallMetrics(timeline);
  const questionSummaries = computeQuestionSummaries(timeline, questionManager);

  // Compute average syllable rate from speaking ratio and rough estimation
  // (not directly available in timeline, so we skip or use a placeholder)
  const feedback = generateFeedback(overallMetrics);

  return {
    totalDurationMs,
    overallMetrics,
    questionSummaries,
    timeline,
    feedback,
  };
}

function computeOverallMetrics(timeline: TimelineEntry[]): OverallMetrics {
  if (timeline.length === 0) {
    return {
      avgAttentionScore: 0,
      avgSmile: 0,
      avgBrowTension: 0,
      avgJawClench: 0,
      avgVolume: 0,
      volumeConsistency: 0,
      avgSpeakingRatio: 0,
      avgPitchHz: 0,
      pitchVariance: 0,
      totalLongPauses: 0,
    };
  }

  const n = timeline.length;
  let attentionSum = 0;
  let smileSum = 0;
  let browTensionSum = 0;
  let volumeSum = 0;
  let speakingRatioSum = 0;
  let pitchSum = 0;
  let pitchCount = 0;
  let pitchVarianceSum = 0;
  let longPauses = 0;

  for (const entry of timeline) {
    attentionSum += entry.attentionScore;
    smileSum += entry.smile;
    browTensionSum += entry.browTension;
    volumeSum += entry.volume;
    speakingRatioSum += entry.speakingRatio;
    if (entry.pitchHz > 0) {
      pitchSum += entry.pitchHz;
      pitchCount++;
    }
    pitchVarianceSum += entry.pitchVariance;
    longPauses += entry.longPauseCount;
  }

  // Volume consistency: from volume array
  const volumes = timeline.map((e) => e.volume).filter((v) => v > 0.01);
  let volumeConsistency = 1;
  if (volumes.length >= 2) {
    const mean = volumes.reduce((a, b) => a + b, 0) / volumes.length;
    if (mean > 0.001) {
      const variance =
        volumes.reduce((sum, v) => sum + (v - mean) ** 2, 0) / volumes.length;
      const cv = Math.sqrt(variance) / mean;
      volumeConsistency = Math.max(0, Math.min(1, 1 - cv));
    }
  }

  return {
    avgAttentionScore: attentionSum / n,
    avgSmile: smileSum / n,
    avgBrowTension: browTensionSum / n,
    avgJawClench: 0, // not tracked in timeline buckets; could be added
    avgVolume: volumeSum / n,
    volumeConsistency,
    avgSpeakingRatio: speakingRatioSum / n,
    avgPitchHz: pitchCount > 0 ? pitchSum / pitchCount : 0,
    pitchVariance: pitchVarianceSum / n,
    totalLongPauses: longPauses,
  };
}

function computeQuestionSummaries(
  timeline: TimelineEntry[],
  questionManager: QuestionManager,
): QuestionSummary[] {
  if (!questionManager.hasQuestions) return [];

  const records = questionManager.getRecords();
  return records.map((record) => {
    const entries = timeline.filter(
      (e) => e.questionId === record.question.id,
    );
    const metrics = computeOverallMetrics(entries);
    const feedback = generateFeedback(metrics);

    return {
      questionId: record.question.id,
      questionText: record.question.text,
      durationMs: record.durationMs,
      avgAttentionScore: metrics.avgAttentionScore,
      avgSmile: metrics.avgSmile,
      avgBrowTension: metrics.avgBrowTension,
      avgVolume: metrics.avgVolume,
      avgSpeakingRatio: metrics.avgSpeakingRatio,
      avgPitchHz: metrics.avgPitchHz,
      pitchVariance: metrics.pitchVariance,
      longPauseCount: metrics.totalLongPauses,
      feedback,
    };
  });
}
