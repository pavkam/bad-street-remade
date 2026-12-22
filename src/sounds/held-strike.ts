import type { Cue } from '../audio/index.js';
import { cue, TUNE } from './effects/cue.js';

/** The player holds someone up. It plays until the hold is over, which ends it. */
export const heldStrike: Cue = { ...cue('held-strike', TUNE), loop: true };
