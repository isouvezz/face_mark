import type { FeedbackItem, OverallMetrics } from './types.js';
import {
  FEEDBACK_ATTENTION_LOW,
  FEEDBACK_BROW_TENSION_HIGH,
  FEEDBACK_VOLUME_LOW,
  FEEDBACK_SPEAKING_RATIO_LOW,
  FEEDBACK_PITCH_VARIANCE_HIGH,
  FEEDBACK_LONG_PAUSES_HIGH,
  FEEDBACK_PACE_LOW,
  FEEDBACK_PACE_HIGH,
} from './constants.js';

/**
 * Generate physical-signal-based feedback items from session metrics.
 *
 * LEGAL: All observations describe measured physical signals.
 * No emotion labels, personality judgments, or suitability scores.
 */
export function generateFeedback(
  metrics: OverallMetrics,
  avgSyllableRate?: number,
): FeedbackItem[] {
  const items: FeedbackItem[] = [];

  // Eye contact / attention
  if (metrics.avgAttentionScore < FEEDBACK_ATTENTION_LOW) {
    items.push({
      category: 'eye-contact',
      observation: `평균 시선 유지 점수가 ${Math.round(metrics.avgAttentionScore)}이었습니다 (카메라 방향 기준).`,
      suggestion: '카메라 렌즈를 바라보는 시간을 늘려 보세요.',
      level: metrics.avgAttentionScore < 30 ? 'notable' : 'moderate',
    });
  }

  // Facial tension
  if (metrics.avgBrowTension > FEEDBACK_BROW_TENSION_HIGH) {
    items.push({
      category: 'facial-tension',
      observation: `이마 근육 긴장도 평균이 ${(metrics.avgBrowTension * 100).toFixed(0)}%로 측정되었습니다.`,
      suggestion: '답변 사이에 얼굴 근육을 잠시 이완해 보세요.',
      level: metrics.avgBrowTension > 0.6 ? 'notable' : 'moderate',
    });
  }

  if (metrics.avgJawClench > 0.3) {
    items.push({
      category: 'facial-tension',
      observation: `턱 긴장도 평균이 ${(metrics.avgJawClench * 100).toFixed(0)}%로 측정되었습니다.`,
      suggestion: '턱에 힘이 들어가지 않도록 의식해 보세요.',
      level: 'moderate',
    });
  }

  // Voice volume
  if (metrics.avgVolume < FEEDBACK_VOLUME_LOW) {
    items.push({
      category: 'voice-volume',
      observation: '세션 전반에 걸쳐 음성 볼륨이 낮게 측정되었습니다.',
      suggestion: '마이크와의 거리를 확인하고, 조금 더 큰 목소리로 답변해 보세요.',
      level: 'moderate',
    });
  }

  if (metrics.volumeConsistency < 0.5) {
    items.push({
      category: 'voice-volume',
      observation: `음성 볼륨 일관성이 ${(metrics.volumeConsistency * 100).toFixed(0)}%로, 변동이 큰 편이었습니다.`,
      suggestion: '일정한 크기의 목소리를 유지해 보세요.',
      level: 'info',
    });
  }

  // Speaking ratio / pauses
  if (metrics.avgSpeakingRatio < FEEDBACK_SPEAKING_RATIO_LOW) {
    items.push({
      category: 'pauses',
      observation: `전체 시간 중 발화 비율이 ${(metrics.avgSpeakingRatio * 100).toFixed(0)}%였습니다.`,
      suggestion: '답변 내용을 미리 정리하면 침묵 구간을 줄일 수 있습니다.',
      level: 'moderate',
    });
  }

  if (metrics.totalLongPauses > FEEDBACK_LONG_PAUSES_HIGH) {
    items.push({
      category: 'pauses',
      observation: `2초 이상의 긴 침묵이 ${metrics.totalLongPauses}회 감지되었습니다.`,
      suggestion: '생각을 정리할 때 "잠시 생각해 보겠습니다" 같은 연결 표현을 활용해 보세요.',
      level: metrics.totalLongPauses > 6 ? 'notable' : 'moderate',
    });
  }

  // Speaking pace
  if (avgSyllableRate !== undefined) {
    if (avgSyllableRate > 0 && avgSyllableRate < FEEDBACK_PACE_LOW) {
      items.push({
        category: 'speaking-pace',
        observation: `추정 발화 속도가 분당 약 ${avgSyllableRate}음절이었습니다 (일반 대화 기준 약 200-250).`,
        suggestion: '핵심 내용을 먼저 전달하고, 부연을 이어가는 구조로 답변해 보세요.',
        level: 'info',
      });
    }
    if (avgSyllableRate > FEEDBACK_PACE_HIGH) {
      items.push({
        category: 'speaking-pace',
        observation: `추정 발화 속도가 분당 약 ${avgSyllableRate}음절로 빠른 편이었습니다.`,
        suggestion: '문장 사이에 짧은 호흡을 넣으면 전달력이 높아집니다.',
        level: 'moderate',
      });
    }
  }

  // Pitch stability
  if (metrics.pitchVariance > FEEDBACK_PITCH_VARIANCE_HIGH) {
    items.push({
      category: 'pitch-stability',
      observation: `음높이 변동 폭이 평균보다 넓게 측정되었습니다 (변동 지수: ${metrics.pitchVariance.toFixed(2)}).`,
      suggestion: '일정한 톤을 유지하면서 강조할 부분에서만 변화를 주면 효과적입니다.',
      level: 'info',
    });
  }

  // Positive observations
  if (metrics.avgSmile > 0.2) {
    items.push({
      category: 'facial-tension',
      observation: `미소 신호가 평균 ${(metrics.avgSmile * 100).toFixed(0)}% 수준으로 감지되었습니다.`,
      suggestion: '자연스러운 표정을 유지하고 있습니다.',
      level: 'info',
    });
  }

  return items;
}
