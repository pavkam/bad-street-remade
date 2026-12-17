import { type GameSound, Strength } from './game-sound.js';
import { instrument, notes } from './notation.js';

const recoveryTail = instrument({ transpose: -1, glide: 2 });

/** Someone recovers and appears again. */
export const recovery: GameSound = {
  name: 'recovery',
  strength: Strength.Blast,
  voices: [
    function* answer() {
      yield* notes('hold/1 hold/18');
      yield instrument({ transpose: -3, vibrato: { depth: 64, halfCycleSteps: 2, stepped: true } });
      yield* notes('G#5/1~ B6/72 hold/24');
    },
    function* middleRise() {
      yield instrument({ transpose: -1, glide: 7 });
      yield* notes('D2/1~ A4/18');
      yield recoveryTail;
      yield* notes('C3/1~ B4/48~ B4/48');
    },
    function* lowRise() {
      yield instrument({ glide: 6 });
      yield* notes('C2/1~ G4/18');
      yield recoveryTail;
      yield* notes('C3/1~ B4/48~ B4/48');
    },
  ],
};
