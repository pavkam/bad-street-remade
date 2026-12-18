import { play, track } from '../audio/index.js';

/** A blow pushes someone back. */
export const knockback = track([
  () => [],
  function* () {
    yield play('C1', 667, { vibrato: { depth: 79, periodMs: 222 } });
  },
  function* () {
    yield play('C4', 667);
  },
]);
