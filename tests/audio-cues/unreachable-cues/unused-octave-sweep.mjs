import { placeOfRung } from '../../adapters/recorded/ladder-rungs.mjs';
import { instrument, notes } from '../../../dist/sounds/notation.js';

// Selector 13 of the original's table, which nothing requests (README.md).
export const unusedOctaveSweep = {
  name: 'unused-octave-sweep',
  strength: placeOfRung(6),
  voices: [
    function* sweep() {
      yield instrument({ transpose: 7, glide: 21 });
      yield* notes('G2/2~ G6/2~ G2/12');
    },
  ],
};
