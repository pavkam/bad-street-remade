import { track } from '../audio/index.js';

/** The player or the gorilla comes down. */
export const landing = track([
  function* (composer) {
    yield composer.G1(24);
  },
]);
