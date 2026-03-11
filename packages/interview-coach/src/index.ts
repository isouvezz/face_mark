// Public API
export { InterviewCoach } from './InterviewCoach.js';
export { Timeline } from './Timeline.js';
export { QuestionManager } from './QuestionManager.js';
export { generateSessionSummary } from './SummaryGenerator.js';
export { generateFeedback } from './feedback.js';

// Types
export type {
  SessionConfig,
  InterviewQuestion,
  TimelineEntry,
  QuestionSummary,
  SessionSummary,
  OverallMetrics,
  FeedbackItem,
  FeedbackCategory,
  FeedbackLevel,
  CoachTick,
  CoachEventMap,
  CoachEventName,
  CoachState,
} from './types.js';

// Constants
export {
  DEFAULT_BUCKET_SECONDS,
  FEEDBACK_ATTENTION_LOW,
  FEEDBACK_BROW_TENSION_HIGH,
  FEEDBACK_VOLUME_LOW,
  FEEDBACK_SPEAKING_RATIO_LOW,
  FEEDBACK_PITCH_VARIANCE_HIGH,
  FEEDBACK_LONG_PAUSES_HIGH,
  FEEDBACK_PACE_LOW,
  FEEDBACK_PACE_HIGH,
} from './constants.js';
