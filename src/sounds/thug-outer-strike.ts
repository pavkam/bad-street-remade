import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/thug-outer-strike.json' with { type: 'json' };

/** The thug's outer strike. */
export const thugOuterStrike = percussion(score as Patch, HIT);
