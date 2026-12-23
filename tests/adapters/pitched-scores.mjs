// The pitched effects as tracks. The game plays recordings made from their scores, so only the scores can
// be read note by note, as the recordings of the original are compared.
import { readFileSync } from 'node:fs';
import { effect } from '../../dist/sounds/effects/index.js';
import { scores } from '../../dist/sounds/effects/scores.js';

/** The two held notes of the original. Since 2026-12-23 the game plays a struck fanfare instead. */
export const extraLife = effect(
  JSON.parse(
    readFileSync(new URL('../audio-cues/retired-cues/extra-life.json', import.meta.url), 'utf8'),
  ),
);
export const grannyProjectile = effect(scores['purse-throw']);
export const grannyTurn = effect(scores['purse-spin']);
export const jump = effect(scores.jump);
