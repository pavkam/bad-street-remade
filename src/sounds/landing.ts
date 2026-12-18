import { track } from '../audio/index.js';

/** The player or the gorilla comes down. */
export const landing = track([
  function* ({ play }) {
    yield play('G1', 667);
  },
]);
