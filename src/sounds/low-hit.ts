import { type GameSound, Strength } from './game-sound.js';
import { impactRise, impactTop } from './instruments.js';
import { instrument, notes } from './notation.js';

/** A low blow lands. */
export const lowHit: GameSound = {
  name: 'low-hit',
  strength: Strength.HeavyHit,
  voices: [
    function* rise() {
      yield impactRise;
      yield* notes('C0/24');
    },
    function* highImpact() {
      yield impactTop;
      yield* notes('C6/24');
    },
    function* fifth() {
      yield instrument();
      yield* notes('G4/24');
    },
  ],
};
