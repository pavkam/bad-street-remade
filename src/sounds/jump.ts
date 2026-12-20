import { effect } from './effects/index.js';
import score from './effects/jump.json' with { type: 'json' };

/** The player leaves the ground. */
export const jump = effect(score);
