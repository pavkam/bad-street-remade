import type { Patch } from '../audio/percussion.js';
import { percussion } from './effects/index.js';
import score from './effects/jump.json' with { type: 'json' };

/** The player leaves the ground. */
export const jump = percussion(score as Patch);
