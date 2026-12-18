import { track } from '../audio/index.js';

/** The player strikes forward. */
export const forwardStrike = track([
  function* ({ play }) {
    const vibrato = { depth: 9, periodMs: 222 } as const;

    yield play('C2', 1333, { vibrato, legato: true });
    yield play('C2', 1333, { vibrato });
  },
  function* ({ play }) {
    yield play('G4', 1333, { legato: true });
    yield play('G4', 1333);
  },
]);
