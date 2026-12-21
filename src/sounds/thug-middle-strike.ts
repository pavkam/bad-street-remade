import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/thug-middle-strike.json' with { type: 'json' };

/** The thug's middle strike. */
export const thugMiddleStrike = percussion(score as Patch, HIT);
