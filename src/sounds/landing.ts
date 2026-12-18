import { play, track } from '../audio/index.js';

/** The player or the gorilla comes down. */
export const landing = track([
  function* () {
    yield play('G1', 667);
  },
  function* () {
    yield play('F3', 667, { vibrato: { depth: 79, periodMs: 222 } });
  },
]);
