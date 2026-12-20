import { effect } from './effects/index.js';
import score from './effects/recovery.json' with { type: 'json' };

/** Someone recovers and appears again. */
export const recovery = effect(score);
