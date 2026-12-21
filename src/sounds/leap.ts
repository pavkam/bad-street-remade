import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/leap.json' with { type: 'json' };

/** The player leaves the ground into a flying kick: a soft swish that leaves the kick to be heard. */
export const leap = percussion(score as Patch, HIT);
