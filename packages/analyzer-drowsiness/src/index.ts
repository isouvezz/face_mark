// Main analyzer (primary export)
export { DrowsinessAnalyzer } from './DrowsinessAnalyzer.js';

// Types
export type { DrowsinessResult, DrowsinessMetrics, BlinkEvent } from './types.js';

// Utility functions for fine-grained access
export { calculateEAR, calculateAverageEAR } from './ear.js';
export { calculateMAR, isYawning } from './mar.js';
export { calculatePERCLOS } from './perclos.js';
export { calculateDrowsinessScore } from './score.js';

// Detector classes
export { BlinkDetector } from './blink.js';
export { HeadNodDetector } from './headNod.js';
export { YawnDetector } from './yawn.js';

// Math utilities
export { euclideanDistance } from './math.js';
