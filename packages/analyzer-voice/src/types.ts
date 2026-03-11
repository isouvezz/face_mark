// ============================================================
// Voice analyzer configuration
// ============================================================

export interface VoiceConfig {
  /** Analysis interval in milliseconds (default: 200, matching face-mark 5fps) */
  analysisIntervalMs?: number;
  /** Sliding window for aggregate metrics in seconds (default: 60) */
  windowSizeSeconds?: number;
  /** VAD energy threshold (0-1, default: 0.02) */
  vadThreshold?: number;
  /** Minimum silence duration in ms to count as a "long pause" (default: 2000) */
  pauseThresholdMs?: number;
  /** FFT size for AnalyserNode (default: 2048) */
  fftSize?: number;
}

// ============================================================
// Per-tick output
// ============================================================

export interface VoiceResult {
  /** Timestamp (performance.now()) */
  ts: number;
  /** Whether speech is currently detected */
  isSpeaking: boolean;
  /** RMS volume (0-1 normalized) */
  volume: number;
  /** Volume consistency in sliding window (0-1, 1 = very consistent) */
  volumeConsistency: number;
  /** Estimated fundamental frequency in Hz (0 if unvoiced) */
  pitchHz: number;
  /** Pitch variance in sliding window (lower = more stable voice) */
  pitchVariance: number;
  /** Estimated syllable rate (syllables per minute approximation) */
  syllableRate: number;
  /** Current silence duration in ms (0 if currently speaking) */
  currentSilenceMs: number;
  /** Number of long pauses (> pauseThresholdMs) in sliding window */
  longPauseCount: number;
  /** Speaking ratio in sliding window (0-1, portion of time spent speaking) */
  speakingRatio: number;
}

// ============================================================
// Internal data structures
// ============================================================

export interface AudioSnapshot {
  ts: number;
  rms: number;
  isSpeaking: boolean;
  pitchHz: number;
}

// ============================================================
// Events
// ============================================================

export interface VoiceEventMap {
  result: VoiceResult;
  error: VoiceError;
  stateChange: VoiceState;
}

export type VoiceEventName = keyof VoiceEventMap;

export interface VoiceError {
  code: VoiceErrorCode;
  message: string;
}

export type VoiceErrorCode =
  | 'AUDIO_CONTEXT_FAILED'
  | 'MICROPHONE_ACCESS_DENIED'
  | 'ANALYSER_ERROR'
  | 'UNKNOWN';

export type VoiceState = 'idle' | 'running' | 'paused' | 'disposed';
