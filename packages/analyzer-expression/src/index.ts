// @face-mark/analyzer-expression
// Expression signal analyzer — physical measurements only, no emotion labels.

export { ExpressionAnalyzer } from './ExpressionAnalyzer.js';
export { extractExpressionFeatures, blendshapesToMap } from './features.js';
export type { ExpressionFeatures } from './features.js';
export { calculateExpressionVariance } from './variance.js';
export { detectTransition } from './transition.js';
export type { ExpressionResult } from './types.js';
