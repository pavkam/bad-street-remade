// The shipped pitched effects as tracks. The game plays recordings made from them, so only their scores can
// be read note by note, as the recordings of the original are compared.
import { effect } from '../../dist/sounds/effects/index.js';
import { scores } from '../../dist/sounds/effects/scores.js';

export const extraLife = effect(scores['extra-life']);
export const grannyProjectile = effect(scores['granny-projectile']);
export const grannyTurn = effect(scores['granny-turn']);
export const jump = effect(scores.jump);
