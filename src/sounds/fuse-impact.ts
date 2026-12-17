import { type GameSound, Strength } from './game-sound.js';
import { instrument, notes } from './notation.js';

/** The bomb goes off, or the motorcycle crashes. */
export const fuseImpact: GameSound = {
  name: 'fuse-impact',
  strength: Strength.Blast,
  voices: [
    function* lowFifth() {
      yield instrument();
      yield* notes('G4/48~ G4/48');
    },
    function* middleFifth() {
      yield instrument();
      yield* notes('G5/48~ G5/48');
    },
    function* highFifth() {
      yield instrument({ transpose: -3 });
      yield* notes('G4/48~ G4/48');
    },
  ],
};
