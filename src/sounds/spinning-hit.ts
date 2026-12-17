import { Track } from '../audio/index.js';

/** A blow spins the player round. */
export const spinningHit = new Track([
  function* (composer) {
    composer.slide(3);
    composer.vibrato({ depth: 160, halfCycleSteps: 2, begins: 'falling' });
    yield composer.C2(12);
  },
  function* (composer) {
    composer.slide(1);
    composer.vibrato({ depth: 252, halfCycleSteps: 2 });
    yield composer.C8(12);
  },
  function* (composer) {
    yield composer.G2(12);
  },
]);
