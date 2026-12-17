import { type GameSound, Strength } from './game-sound.js';
import { fallingSlide } from './instruments.js';
import { notes } from './notation.js';

/** The player punches. It stands with the theme, so it is never heard, as in the original. */
export const punch: GameSound = {
  name: 'punch',
  strength: Strength.Theme,
  voices: [
    function* descendingFifth() {
      yield fallingSlide;
      yield* notes('G6/2~ G2/8');
    },
  ],
};
