import { type GameSound, Strength } from './game-sound.js';
import { instrument, notes } from './notation.js';

/** The granny throws her purse. */
export const grannyProjectile: GameSound = {
  name: 'granny-projectile',
  strength: Strength.Fanfare,
  voices: [
    function* octaveSteps() {
      yield* notes('G4/2');
      yield instrument({ glide: 17 });
      yield* notes('G4/2~ G5/6~ G3/48');
    },
    function* fifths() {
      yield instrument({ transpose: 1, glide: 12 });
      yield* notes('G4/2~ G5/6~ G3/48');
    },
  ],
};
