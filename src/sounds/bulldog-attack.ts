import { type GameSound, Strength } from './game-sound.js';
import { highStrike, impactRise } from './instruments.js';
import { instrument, notes } from './notation.js';

/** The bulldog barks as it attacks. */
export const bulldogAttack: GameSound = {
  name: 'bulldog-attack',
  strength: Strength.Bark,
  voices: [
    function* lowBark() {
      yield impactRise;
      yield* notes('C0/4 hold/2');
    },
    function* middleBark() {
      yield highStrike;
      yield* notes('C6/4 hold/2');
    },
    function* highBark() {
      yield instrument({ transpose: -3 });
      yield* notes('G4/4 hold/2');
    },
  ],
};
