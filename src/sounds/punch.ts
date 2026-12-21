import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/punch.json' with { type: 'json' };

/** The player punches. */
export const punch = percussion(score as Patch, HIT);
