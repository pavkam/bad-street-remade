import { track } from '../audio/index.js';

/** A blow pushes someone back. */
export const knockback = track([
  // Nothing to play.
  () => [],
  function* ({ play }) {
    yield play('C4', 667);
  },
]);
