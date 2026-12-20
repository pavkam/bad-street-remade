import { effect } from './effects/index.js';
import score from './effects/headbutt.json' with { type: 'json' };

/** The player lands a headbutt. */
export const headbutt = effect(score);
