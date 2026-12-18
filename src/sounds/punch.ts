import { track } from '../audio/index.js';

/** The player punches. */
export const punch = track([
  function* (composer) {
    composer.slide(21);
    yield composer.G6(2, { tied: true });
    yield composer.G2(8);
  },
]);
