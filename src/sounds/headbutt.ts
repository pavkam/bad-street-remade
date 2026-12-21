import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/headbutt.json' with { type: 'json' };

/** The player lands a headbutt. */
export const headbutt = percussion(score as Patch, HIT);
