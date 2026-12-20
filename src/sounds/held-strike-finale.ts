import { effect } from './effects/index.js';
import score from './effects/held-strike-finale.json' with { type: 'json' };

/** The player throws whom they held. */
export const heldStrikeFinale = effect(score);
