import { effect } from './effects/index.js';
import score from './effects/knockback.json' with { type: 'json' };

/** A blow pushes someone back. */
export const knockback = effect(score);
