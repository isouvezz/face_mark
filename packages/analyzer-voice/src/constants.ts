// ============================================================
// Voice analyzer defaults
// ============================================================

/** Default analysis interval in ms (matches face-mark 5fps) */
export const DEFAULT_ANALYSIS_INTERVAL_MS = 200;

/** Default sliding window size in seconds */
export const DEFAULT_VOICE_WINDOW_SECONDS = 60;

/** Default VAD energy threshold (RMS below this = silence) */
export const DEFAULT_VAD_THRESHOLD = 0.02;

/** Default long pause threshold in ms */
export const DEFAULT_PAUSE_THRESHOLD_MS = 2000;

/** Default FFT size for AnalyserNode */
export const DEFAULT_FFT_SIZE = 2048;

// ============================================================
// Pitch estimation
// ============================================================

/** Minimum detectable pitch in Hz (human voice floor) */
export const PITCH_MIN_HZ = 60;

/** Maximum detectable pitch in Hz (human voice ceiling) */
export const PITCH_MAX_HZ = 500;

// ============================================================
// Ring buffer
// ============================================================

/** Capacity = windowSeconds * (1000 / intervalMs) */
export const RING_BUFFER_DEFAULT_CAPACITY = 300; // 60s * 5/s
