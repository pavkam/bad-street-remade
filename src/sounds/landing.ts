import { Track } from '../audio/index.js';

/** The player or the gorilla comes down. */
export const landing = new Track([
  function* (composer) {
    yield composer.G1(24);
  },
]);
