import { Track } from '../audio/index.js';

/** The player earns a life, or collects a heart. */
export const extraLife = new Track([
  function* (composer) {
    composer.slide(3);
    yield composer.C5(72);
  },
  function* (composer) {
    composer.slide(3);
    yield composer.G3(72);
  },
]);
