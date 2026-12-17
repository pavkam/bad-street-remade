import { Track } from '../audio/index.js';

/** A blow pushes someone back. */
export const knockback = new Track([
  // Nothing to play.
  () => [],
  function* (composer) {
    composer.vibrato({ depth: 79, halfCycleSteps: 4 });
    yield composer.C1(24);
  },
  function* (composer) {
    composer.slide(3);
    yield composer.C4(24);
  },
]);
