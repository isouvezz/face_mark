// Public API
export { VoiceProcessor } from './VoiceProcessor.js';

// Types
export type {
  VoiceConfig,
  VoiceResult,
  VoiceEventMap,
  VoiceEventName,
  VoiceState,
  VoiceError,
  VoiceErrorCode,
  AudioSnapshot,
} from './types.js';

// Utilities (for testing and advanced usage)
export { calculateRMS, calculateVolumeConsistency } from './volume.js';
export { isVoiceActive } from './vad.js';
export { estimateF0, calculatePitchVariance } from './pitch.js';
export { estimateSyllableRate } from './pace.js';
export { PauseDetector } from './pause.js';

// Constants
export {
  DEFAULT_ANALYSIS_INTERVAL_MS,
  DEFAULT_VOICE_WINDOW_SECONDS,
  DEFAULT_VAD_THRESHOLD,
  DEFAULT_PAUSE_THRESHOLD_MS,
  DEFAULT_FFT_SIZE,
  PITCH_MIN_HZ,
  PITCH_MAX_HZ,
} from './constants.js';
