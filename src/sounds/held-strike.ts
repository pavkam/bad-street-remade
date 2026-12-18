import { glideTo, hold, play, rest, track } from '../audio/index.js';

/** The player holds someone up. It plays until the hold is over, which ends it. */
export const heldStrike = track([
  function* () {
    for (;;) {
      yield play('G5', 56);
    }
  },
  function* () {
    for (;;) {
      yield play('G4', 56);
      yield hold(83);
      yield play('F3', 56);
      yield hold(56);
      yield play('F1', 56);
      yield play('C4', 56);
      yield hold(28);
    }
  },
  function* () {
    yield rest(28);

    for (;;) {
      yield glideTo('G2', 1333, { overMs: 655.2, legato: true });
    }
  },
]);
