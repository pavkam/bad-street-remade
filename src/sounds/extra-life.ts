import { play, track } from '../audio/index.js';

/** The player earns a life, or collects a heart. */
export const extraLife = track([
  function* () {
    yield play('C5', 2000);
  },
  function* () {
    yield play('G3', 2000);
  },
]);
