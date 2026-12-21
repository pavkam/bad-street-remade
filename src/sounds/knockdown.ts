import type { Patch } from '../audio/percussion.js';
import { percussion, TUNE } from './effects/index.js';
import score from './effects/knockdown.json' with { type: 'json' };

/** The player goes down. */
export const knockdown = percussion(score as Patch, TUNE);
