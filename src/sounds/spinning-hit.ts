import { play, track } from '../audio/index.js';

/** A blow spins the player round. */
export const spinningHit = track([
  function* () {
    const vibrato = { depth: 160, periodMs: 111, begins: 'falling', pull: 3 } as const;

    yield play('C2', 333, { vibrato });
  },
  function* () {
    const vibrato = { depth: 252, periodMs: 111, pull: 1 };

    yield play('C8', 333, { vibrato });
  },
  function* () {
    yield play('G2', 333);
  },
]);
