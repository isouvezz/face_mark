import type { FaceMarkOptions, FaceAnalysisResult } from '@face-mark/core';
import type { VoiceConfig, VoiceResult } from '@face-mark/analyzer-voice';

// ============================================================
// Session configuration
// ============================================================

export interface SessionConfig {
  /** face-mark options (passed to FaceMark constructor) */
  faceMarkOptions: FaceMarkOptions;
  /** Voice analyzer config */
  voiceConfig?: VoiceConfig;
  /** List of interview questions (optional) */
  questions?: InterviewQuestion[];
  /** Timeline bucket size in seconds (default: 1) */
  timelineBucketSeconds?: number;
}

export interface InterviewQuestion {
  id: string;
  text: string;
  /** Recommended answer duration in seconds (optional hint) */
  durationHintSeconds?: number;
}

// ============================================================
// Timeline
// ============================================================

export interface TimelineEntry {
  /** Bucket start timestamp */
  ts: number;
  /** Bucket end timestamp */
  tsEnd: number;
  /** Average attention score in this bucket */
  attentionScore: number;
  /** Average expression variance */
  expressionVariance: number;
  /** Average smile intensity */
  smile: number;
  /** Average brow tension */
  browTension: number;
  /** Average volume */
  volume: number;
  /** Speaking ratio in this bucket */
  speakingRatio: number;
  /** Average pitch Hz */
  pitchHz: number;
  /** Pitch variance */
  pitchVariance: number;
  /** Number of long pauses in this bucket */
  longPauseCount: number;
  /** Head yaw (degrees) */
  headYaw: number;
  /** Head pitch (degrees) */
  headPitch: number;
  /** Current question ID if applicable */
  questionId?: string;
}

// ============================================================
// Summary
// ============================================================

export interface QuestionSummary {
  questionId: string;
  questionText: string;
  durationMs: number;
  avgAttentionScore: number;
  avgSmile: number;
  avgBrowTension: number;
  avgVolume: number;
  avgSpeakingRatio: number;
  avgPitchHz: number;
  pitchVariance: number;
  longPauseCount: number;
  feedback: FeedbackItem[];
}

export interface SessionSummary {
  totalDurationMs: number;
  overallMetrics: OverallMetrics;
  questionSummaries: QuestionSummary[];
  timeline: TimelineEntry[];
  feedback: FeedbackItem[];
}

export interface OverallMetrics {
  avgAttentionScore: number;
  avgSmile: number;
  avgBrowTension: number;
  avgJawClench: number;
  avgVolume: number;
  volumeConsistency: number;
  avgSpeakingRatio: number;
  avgPitchHz: number;
  pitchVariance: number;
  totalLongPauses: number;
}

// ============================================================
// Feedback (physical signals only — NO judgments)
// ============================================================

export type FeedbackCategory =
  | 'eye-contact'
  | 'head-stability'
  | 'facial-tension'
  | 'voice-volume'
  | 'speaking-pace'
  | 'pauses'
  | 'pitch-stability';

export type FeedbackLevel = 'info' | 'moderate' | 'notable';

export interface FeedbackItem {
  category: FeedbackCategory;
  /** Observed signal description (NOT a judgment) */
  observation: string;
  /** Neutral coaching suggestion */
  suggestion: string;
  level: FeedbackLevel;
}

// ============================================================
// Coach events
// ============================================================

export interface CoachTick {
  face: FaceAnalysisResult | null;
  voice: VoiceResult | null;
  ts: number;
}

export interface CoachEventMap {
  tick: CoachTick;
  timelineBucket: TimelineEntry;
  sessionEnd: SessionSummary;
  questionChange: { index: number; question: InterviewQuestion };
  error: { source: 'face' | 'voice' | 'coach'; code: string; message: string };
  stateChange: CoachState;
}

export type CoachEventName = keyof CoachEventMap;

export type CoachState =
  | 'idle'
  | 'setup'
  | 'calibrating'
  | 'practicing'
  | 'reviewing'
  | 'error';
