import { glideTo, play, rest, track } from '../audio/index.js';

/** The player holds someone up. It plays until the hold is over, which ends it. */
export const heldStrike = track([
  function* () {
    for (;;) {
      yield play('G5', 56);
    }
  },
  function* () {
    yield rest(28);

    for (;;) {
      yield glideTo('G2', 1333, { overMs: 655.2, legato: true });
    }
  },
]);
