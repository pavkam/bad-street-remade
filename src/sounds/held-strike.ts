import { type GameSound, Strength } from './game-sound.js';
import { heldDrone, heldGlide } from './instruments.js';
import { instrument, notes } from './notation.js';

/** The player holds someone up. It plays until the hold is over, which ends it. */
export const heldStrike: GameSound = {
  name: 'held-strike',
  strength: Strength.HeldStrike,
  voices: [
    function* drone() {
      yield heldDrone;

      for (;;) {
        yield* notes('G5/2');
      }
    },
    function* answer() {
      yield instrument({ transpose: -1 });

      for (;;) {
        yield* notes('G5/2 hold/3 F4/2 hold/2 F2/2 C5/2 hold/1');
      }
    },
    function* sustain() {
      yield heldGlide;
      yield* notes('C0/1~');

      for (;;) {
        yield* notes('G3/48~');
      }
    },
  ],
};
