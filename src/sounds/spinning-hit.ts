import { type GameSound, Strength } from './game-sound.js';
import { impactRise, impactTop } from './instruments.js';
import { instrument, notes } from './notation.js';

/** A blow spins the player round. */
export const spinningHit: GameSound = {
  name: 'spinning-hit',
  strength: Strength.HeavyHit,
  voices: [
    function* rise() {
      yield impactRise;
      yield* notes('C0/12');
    },
    function* highImpact() {
      yield impactTop;
      yield* notes('C6/12');
    },
    function* fifth() {
      yield instrument({ transpose: -2 });
      yield* notes('G4/12');
    },
  ],
};
