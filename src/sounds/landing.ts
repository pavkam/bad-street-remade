import { type GameSound, Strength } from './game-sound.js';
import { wideVibrato } from './instruments.js';
import { instrument, notes } from './notation.js';

/** The player or the gorilla comes down. */
export const landing: GameSound = {
  name: 'landing',
  strength: Strength.Footfall,
  voices: [
    function* fifth() {
      yield instrument({ transpose: -2 });
      yield* notes('G3/24');
    },
    function* fourth() {
      yield wideVibrato;
      yield* notes('F3/24');
    },
  ],
};
