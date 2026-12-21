import { effect, TUNE } from './effects/index.js';
import score from './effects/granny-turn.json' with { type: 'json' };

/** The granny turns. */
export const grannyTurn = effect(score, TUNE);
