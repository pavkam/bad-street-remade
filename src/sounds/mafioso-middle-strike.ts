import { type GameSound, Strength } from './game-sound.js';
import { fallingSlide, tiedSlide } from './instruments.js';
import { notes, silent } from './notation.js';

/** The mafioso's middle strike. */
export const mafiosoMiddleStrike: GameSound = {
  name: 'mafioso-middle-strike',
  strength: Strength.MafiosoStrike,
  voices: [
    silent,
    function* fallingFifth() {
      yield fallingSlide;
      yield* notes('G5/3 hold/12 hold/2');
    },
    function* octaves() {
      yield tiedSlide;
      yield* notes('A#3/2~ A#4/3~ A#3/3~ hold/9');
    },
  ],
};
