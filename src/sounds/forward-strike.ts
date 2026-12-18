import { play, track } from '../audio/index.js';

/** The player strikes forward. */
export const forwardStrike = track([
  function* () {
    const vibrato = { depth: 9, periodMs: 222 } as const;

    yield play('C2', 1333, { vibrato, legato: true });
    yield play('C2', 1333, { vibrato });
  },
  function* () {
    const vibrato = { depth: 252, periodMs: 111, pull: 1 };

    yield play('C9', 1333, { vibrato, legato: true });
    yield play('C9', 1333, { vibrato });
  },
  function* () {
    yield play('G4', 1333, { legato: true });
    yield play('G4', 1333);
  },
]);
