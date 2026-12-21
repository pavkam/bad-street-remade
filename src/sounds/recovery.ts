import type { Patch } from '../audio/percussion.js';
import { percussion, TUNE } from './effects/index.js';
import score from './effects/recovery.json' with { type: 'json' };

/** Someone recovers and appears again. */
export const recovery = percussion(score as Patch, TUNE);
