import { track } from '../audio/index.js';

/** The bomb goes off, or the motorcycle crashes. */
export const fuseImpact = track([
  function* ({ play }) {
    yield play('G4', 1333, { legato: true });
    yield play('G4', 1333);
  },
  function* ({ play }) {
    yield play('G1', 1333, { legato: true });
    yield play('G1', 1333);
  },
]);
