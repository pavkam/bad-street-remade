import { type GameSound, Strength } from './game-sound.js';
import { octaveWrap, tiedSlide } from './instruments.js';
import { notes, silent } from './notation.js';

/** The mafioso's outer strike. */
export const mafiosoOuterStrike: GameSound = {
  name: 'mafioso-outer-strike',
  strength: Strength.MafiosoStrike,
  voices: [
    silent,
    function* tiedOctaves() {
      yield tiedSlide;
      yield* notes('A#3/2~ A#4/3~ A#3/3~ hold/12');
    },
    function* drop() {
      yield octaveWrap;
      yield* notes('G6/3~ G5/9 hold/12');
    },
  ],
};
