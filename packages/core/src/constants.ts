// ============================================================
// Default engine settings
// ============================================================

/** Default frames per second for capture */
export const DEFAULT_FPS = 5;

/** Default capture interval in milliseconds (1000 / DEFAULT_FPS) */
export const DEFAULT_INTERVAL_MS = 200;

/** Default calibration duration in seconds */
export const DEFAULT_CALIBRATION_SECONDS = 25;

/** Default sliding window size in seconds */
export const DEFAULT_WINDOW_SIZE_SECONDS = 60;

// ============================================================
// Multi-speed pipeline defaults
//
// Inspired by multi-tier processing architecture (high/medium/low fps).
// High-speed analyzers (EAR, blink) run every frame.
// Medium-speed (head pose, attention) run at engine base fps.
// Low-speed (expression, emotion, heavy ML) run decimated.
// ============================================================

/** Default decimation for low-speed analyzers (run every Nth frame) */
export const DEFAULT_LOW_SPEED_DECIMATION = 5;

// ============================================================
// Quality gate thresholds
// ============================================================

/** Minimum frontal score to consider the frame valid */
export const QUALITY_FRONTAL_THRESHOLD = 0.4;

/** Minimum overall confidence to consider the frame valid */
export const QUALITY_CONFIDENCE_THRESHOLD = 0.5;

// ============================================================
// MediaPipe Face Landmark indices
// ============================================================

/** Left eye landmarks for EAR calculation (p1-p6) */
export const LEFT_EYE_INDICES = [33, 160, 158, 133, 153, 144] as const;

/** Right eye landmarks for EAR calculation (p1-p6) */
export const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380] as const;

/** Mouth landmarks for MAR calculation */
export const MOUTH_INDICES = {
  upper: 13,
  lower: 14,
  left: 61,
  right: 291,
} as const;

/** Head pose estimation landmarks */
export const HEAD_POSE_INDICES = {
  noseTip: 1,
  forehead: 10,
  chin: 152,
  leftEarTragion: 234,
  rightEarTragion: 454,
} as const;

// ============================================================
// Drowsiness thresholds
//
// Sources:
//   EAR: Soukupová & Čech (2016), range 0.15-0.30, MediaPipe 기준 0.20-0.25
//   PERCLOS: NHTSA/FHWA P80 standard, >=0.15 피로, >=0.30 졸음
//   Blink: 정상 100-150ms, >500ms microsleep (PMC 6760410)
//   MAR: 0.4-0.75 범위, 말하기 구분 위해 0.5 채택 (LearnOpenCV, PMC 11479241)
//   하품 지속: 생리학적 4-7초, 감지 최소 2초 (Hindawi IJV 2014)
//   가중치: PERCLOS 최강 지표(NHTSA), blink duration 졸음 시 뚜렷 증가(VTI)
// ============================================================

/** EAR threshold as ratio of baseline (70% of calibrated baseline) */
export const EAR_BASELINE_RATIO = 0.7;

/** Default EAR threshold (used before calibration, Soukupová & Čech 2016) */
export const DEFAULT_EAR_THRESHOLD = 0.20;

/**
 * MAR threshold for yawn detection.
 * 0.5 balances sensitivity vs false positives from talking (range in literature: 0.4-0.75).
 * Previous value 0.6 was too strict — missed real yawns.
 */
export const MAR_YAWN_THRESHOLD = 0.5;

/**
 * Minimum yawn duration in ms to count as a real yawn.
 * Physiological yawns last 4-7s; 2s minimum filters out talking/sighing.
 */
export const YAWN_MIN_DURATION_MS = 2000;

/**
 * Minimum blink duration in ms (below this = sensor noise).
 * Normal blink is 100-150ms average; 80ms floor filters noise while keeping fast blinks.
 */
export const BLINK_MIN_DURATION_MS = 80;

/** Maximum blink duration in ms (above this = extended closure / microsleep indicator) */
export const BLINK_MAX_DURATION_MS = 500;

/**
 * PERCLOS normalization ceiling.
 * NHTSA: >=0.15 = fatigued, >=0.30 = drowsy.
 * Normalizing to 0.3 makes the score react appropriately at clinical thresholds.
 */
export const PERCLOS_NORMALIZATION_MAX = 0.3;

/**
 * Drowsiness score weights (must sum to 100).
 * - PERCLOS: strongest drowsiness predictor (NHTSA validated)
 * - Blink duration: increases significantly with drowsiness (VTI research)
 * - Head nod: clear drowsiness indicator, raised from 15→20
 * - Blink frequency: marginal change in drowsiness (16.3→15.8/min), lowered from 15→10
 * - Yawn: may be arousal response (paradoxical), kept at 15
 */
export const DROWSINESS_WEIGHTS = {
  perclos: 35,
  blinkDuration: 20,
  blinkFrequency: 10,
  yawnFrequency: 15,
  headNodFrequency: 20,
} as const;

/** Drowsiness score threshold for alert */
export const DROWSINESS_ALERT_THRESHOLD = 60;

// ============================================================
// Attention thresholds
// ============================================================

/** Head yaw threshold for off-screen detection (degrees) */
export const ATTENTION_YAW_THRESHOLD = 30;

/** Head pitch threshold for off-screen detection (degrees) */
export const ATTENTION_PITCH_THRESHOLD = 25;

/** Gaze direction threshold for off-screen detection (0-1) */
export const ATTENTION_GAZE_THRESHOLD = 0.6;

/** Frontal score threshold for "frontal maintained" */
export const FRONTAL_MAINTAINED_THRESHOLD = 0.7;

/** Ratio of frontal frames to consider frontal maintained */
export const FRONTAL_MAINTAINED_RATIO = 0.8;

// ============================================================
// Expression thresholds
// ============================================================

/** Minimum blendshape score to include in output (noise filter) */
export const BLENDSHAPE_NOISE_FLOOR = 0.01;

/** Expression transition detection threshold */
export const EXPRESSION_TRANSITION_THRESHOLD = 0.3;
