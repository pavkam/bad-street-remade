import { effect } from './effects/index.js';
import score from './effects/fuse-impact.json' with { type: 'json' };

/** The bomb goes off, or the motorcycle crashes. */
export const fuseImpact = effect(score);
