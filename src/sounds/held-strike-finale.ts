import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/held-strike-finale.json' with { type: 'json' };

/** The player throws whom they held. */
export const heldStrikeFinale = percussion(score as Patch, HIT);
