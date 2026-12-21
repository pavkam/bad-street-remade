import type { Patch } from '../audio/percussion.js';
import { percussion } from './effects/index.js';
import score from './effects/spinning-hit.json' with { type: 'json' };

/** A blow spins the player round. */
export const spinningHit = percussion(score as Patch);
