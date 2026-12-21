import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/kick.json' with { type: 'json' };

/** A kick lands: the heaviest of the blows. */
export const kick = percussion(score as Patch, HIT);
