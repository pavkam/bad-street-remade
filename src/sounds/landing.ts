import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/landing.json' with { type: 'json' };

/** The player or the gorilla comes down. */
export const landing = percussion(score as Patch, HIT);
