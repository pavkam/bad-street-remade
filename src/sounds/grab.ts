import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/grab.json' with { type: 'json' };

/** The player takes hold of an opponent. */
export const grab = percussion(score as Patch, HIT);
