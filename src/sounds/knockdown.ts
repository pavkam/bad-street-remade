import { effect } from './effects/index.js';
import score from './effects/knockdown.json' with { type: 'json' };

/** The player goes down. */
export const knockdown = effect(score);
