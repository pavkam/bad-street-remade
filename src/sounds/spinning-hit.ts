import { track } from '../audio/index.js';

/** A blow spins the player round. */
export const spinningHit = track([
  function* (composer) {
    composer.slide(3);
    composer.vibrato({ depth: 160, halfCycleSteps: 2, begins: 'falling' });
    yield composer.C2(12);
  },
  function* (composer) {
    yield composer.G2(12);
  },
]);
