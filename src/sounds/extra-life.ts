import { track } from '../audio/index.js';

/** The player earns a life, or collects a heart. */
export const extraLife = track([
  function* ({ play }) {
    yield play('C5', 2000);
  },
]);
