import { placeOfRung } from '../../adapters/recorded/ladder-rungs.mjs';
import { instrument, notes } from '../../../dist/sounds/notation.js';

// Selector 19 of the original's table, which nothing requests (README.md).
export const unusedSustainedFifth = {
  name: 'unused-sustained-fifth',
  strength: placeOfRung(0),
  voices: [
    function* fifth() {
      yield instrument({ glide: 17 });
      yield* notes('G4/24');
    },
  ],
};
