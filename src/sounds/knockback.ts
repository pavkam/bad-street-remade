import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/knockback.json' with { type: 'json' };

/** A blow pushes someone back. */
export const knockback = percussion(score as Patch, HIT);
