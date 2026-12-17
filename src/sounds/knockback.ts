import { type GameSound, Strength } from './game-sound.js';
import { wideVibrato } from './instruments.js';
import { instrument, notes, silent } from './notation.js';

/** A blow pushes someone back. */
export const knockback: GameSound = {
  name: 'knockback',
  strength: Strength.Blow,
  voices: [
    silent,
    function* lowPulse() {
      yield wideVibrato;
      yield* notes('C1/24');
    },
    function* upperPulse() {
      yield instrument({ transpose: 1, glide: 3 });
      yield* notes('C3/24');
    },
  ],
};
