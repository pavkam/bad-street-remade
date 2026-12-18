import { glideTo, play, track } from '../audio/index.js';

/** The granny throws her purse. */
export const grannyProjectile = track([
  function* () {
    yield play('G4', 56);
    yield play('G4', 56, { legato: true });
    yield glideTo('D5', 167, { cents: 8.6, legato: true });
    yield glideTo('G3', 1333, { overMs: 1321.9 });
  },
  function* () {
    yield play('G5', 56, { legato: true });
    yield glideTo('C6', 167, { cents: 28.8, legato: true });
    yield glideTo('B4', 1333, { cents: 27.2 });
  },
]);
