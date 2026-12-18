import { track } from '../audio/index.js';

/** The player earns a life, or collects a heart. */
export const extraLife = track([
  function* (composer) {
    composer.slide(3);
    yield composer.C5(72);
  },
]);
