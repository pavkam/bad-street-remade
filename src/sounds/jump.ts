import { effect, TUNE } from './effects/index.js';
import score from './effects/jump.json' with { type: 'json' };

/** The player leaves the ground: a rising pitched score. */
export const jump = effect(score, TUNE);
