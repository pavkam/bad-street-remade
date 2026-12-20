import { effect } from './effects/index.js';
import score from './effects/punch.json' with { type: 'json' };

/** The player punches. */
export const punch = effect(score);
