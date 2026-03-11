/** Default timeline bucket size in seconds */
export const DEFAULT_BUCKET_SECONDS = 1;

// ============================================================
// Feedback thresholds (physical signal ranges)
// ============================================================

/** Attention score below this triggers eye-contact feedback */
export const FEEDBACK_ATTENTION_LOW = 50;

/** Brow tension above this triggers facial-tension feedback */
export const FEEDBACK_BROW_TENSION_HIGH = 0.4;

/** Volume below this triggers low-volume feedback */
export const FEEDBACK_VOLUME_LOW = 0.03;

/** Speaking ratio below this triggers low-speaking feedback */
export const FEEDBACK_SPEAKING_RATIO_LOW = 0.3;

/** Pitch variance above this triggers pitch-stability feedback */
export const FEEDBACK_PITCH_VARIANCE_HIGH = 0.5;

/** Long pause count above this triggers pause feedback */
export const FEEDBACK_LONG_PAUSES_HIGH = 3;

/** Syllable rate below this triggers slow pace feedback */
export const FEEDBACK_PACE_LOW = 120;

/** Syllable rate above this triggers fast pace feedback */
export const FEEDBACK_PACE_HIGH = 300;
