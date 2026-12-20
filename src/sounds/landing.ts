import { effect } from './effects/index.js';
import score from './effects/landing.json' with { type: 'json' };

/** The player or the gorilla comes down. */
export const landing = effect(score);
