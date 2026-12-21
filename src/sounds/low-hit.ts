import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/low-hit.json' with { type: 'json' };

/** A low blow lands. */
export const lowHit = percussion(score as Patch, HIT);
