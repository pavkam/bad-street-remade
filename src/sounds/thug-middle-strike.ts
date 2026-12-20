import { effect } from './effects/index.js';
import score from './effects/thug-middle-strike.json' with { type: 'json' };

/** The thug's middle strike. */
export const thugMiddleStrike = effect(score);
