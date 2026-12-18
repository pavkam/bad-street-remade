import { Track } from '../audio/index.js';

/** A blow pushes someone back. */
export const knockback = new Track([
  // Nothing to play.
  () => [],
  function* (composer) {
    composer.slide(3);
    yield composer.C4(24);
  },
]);
