import { placeOfRung } from '../../adapters/recorded/ladder-rungs.mjs';
import { instrument, notes } from '../../../dist/sounds/notation.js';

// Selector 5 of the original's table, which nothing requests (README.md).
export const unusedRisingSlide = {
  name: 'unused-rising-slide',
  strength: placeOfRung(5),
  voices: [
    function* lowFall() {
      yield instrument({ transpose: -2 });
      yield* notes('A3/24 hold/12');
    },
    function* middlePulse() {
      yield instrument({ vibrato: { depth: 79, halfCycleSteps: 4 } });
      yield* notes('G4/24 hold/12');
    },
    function* highRise() {
      yield instrument({ transpose: -2, glide: 3, vibrato: { depth: 20, halfCycleSteps: 2 } });
      yield* notes('D4/1~ G6/36');
    },
  ],
};
