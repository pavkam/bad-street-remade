import { effect } from './effects/index.js';
import score from './effects/low-hit.json' with { type: 'json' };

/** A low blow lands. */
export const lowHit = effect(score);
