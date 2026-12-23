// The pitched effects as tracks. The game plays recordings made from their scores, so only the scores can
// be read note by note.
import { effect } from '../../dist/sounds/effects/index.js';
import { scores } from '../../dist/sounds/effects/scores.js';

export const jump = effect(scores.jump);
export const purseSpin = effect(scores['purse-spin']);
export const purseThrow = effect(scores['purse-throw']);
