import { type GameSound, Strength } from './game-sound.js';
import { highStrike, lowStrike } from './instruments.js';
import { instrument, notes } from './notation.js';

/** The player strikes forward. It stands with the theme, so it is never heard, as in the original. */
export const forwardStrike: GameSound = {
  name: 'forward-strike',
  strength: Strength.Theme,
  voices: [
    function* lowPulse() {
      yield lowStrike;
      yield* notes('C2/48~ C2/48');
    },
    function* middlePulse() {
      yield highStrike;
      yield* notes('C6/48~ C6/48');
    },
    function* highPulse() {
      yield instrument();
      yield* notes('G4/48~ G4/48');
    },
  ],
};
