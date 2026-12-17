import { Track } from '../audio/index.js';

/** The player or the gorilla comes down. */
export const landing = new Track([
  function* (composer) {
    yield composer.G1(24);
  },
  function* (composer) {
    composer.vibrato({ depth: 79, halfCycleSteps: 4 });
    yield composer.F3(24);
  },
]);
