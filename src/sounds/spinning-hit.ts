import { track } from '../audio/index.js';

/** A blow spins the player round. */
export const spinningHit = track([
  function* ({ play }) {
    const vibrato = { depth: 160, periodMs: 111, begins: 'falling', pull: 3 } as const;

    yield play('C2', 333, { vibrato });
  },
  function* ({ play }) {
    yield play('G2', 333);
  },
]);
