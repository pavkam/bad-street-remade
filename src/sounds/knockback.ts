import { play, track } from '../audio/index.js';

/** A blow pushes someone back. */
export const knockback = track([
  // Nothing to play.
  () => [],
  function* () {
    yield play('C4', 667);
  },
]);
