import { play, track } from '../audio/index.js';

/** The bomb goes off, or the motorcycle crashes. */
export const fuseImpact = track([
  function* () {
    yield play('G4', 1333, { legato: true });
    yield play('G4', 1333);
  },
  function* () {
    yield play('G5', 1333, { legato: true });
    yield play('G5', 1333);
  },
  function* () {
    yield play('G1', 1333, { legato: true });
    yield play('G1', 1333);
  },
]);
