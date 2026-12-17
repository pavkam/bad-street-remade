import { type GameSound, Strength } from './game-sound.js';
import { awardSlide } from './instruments.js';
import { instrument, notes } from './notation.js';

/** The player leaves the ground. */
export const jump: GameSound = {
  name: 'jump',
  strength: Strength.Jump,
  voices: [
    function* lowSlide() {
      yield instrument({ transpose: -2, glide: 5 });
      yield* notes('D4/1~ G5/36');
    },
    function* middleSlide() {
      yield awardSlide;
      yield* notes('D4/1~ G5/36');
    },
    function* fifth() {
      yield instrument({ transpose: -3 });
      yield* notes('D4/1~ G5/36');
    },
  ],
};
