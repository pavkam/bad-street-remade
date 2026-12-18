import { play, track } from '../audio/index.js';

/** A low blow lands. */
export const lowHit = track([
  function* () {
    const vibrato = { depth: 160, periodMs: 111, begins: 'falling', pull: 3 } as const;

    yield play('C2', 667, { vibrato });
  },
  function* () {
    const vibrato = { depth: 252, periodMs: 111, pull: 1 };

    yield play('C8', 667, { vibrato });
  },
  function* () {
    yield play('G4', 667);
  },
]);
