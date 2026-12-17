import { type GameSound, Strength } from './game-sound.js';
import { octaveWrap } from './instruments.js';
import { notes } from './notation.js';

/** The granny turns. */
export const grannyTurn: GameSound = {
  name: 'granny-turn',
  strength: Strength.Footfall,
  voices: [
    function* octaveDrop() {
      yield octaveWrap;
      yield* notes('G6/3~ G5/9 hold/6');
    },
  ],
};
