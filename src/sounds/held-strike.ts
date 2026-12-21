import type { Patch } from '../audio/percussion.js';
import { percussion } from './effects/index.js';
import score from './effects/held-strike.json' with { type: 'json' };

/** The player holds someone up. It plays until the hold is over, which ends it. */
export const heldStrike = percussion(score as Patch, { ducksMusic: true });
