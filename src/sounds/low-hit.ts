import { Track } from '../audio/index.js';

/** A low blow lands. */
export const lowHit = new Track([
  function* (composer) {
    composer.slide(3);
    composer.vibrato({ depth: 160, halfCycleSteps: 2, begins: 'falling' });
    yield composer.C2(24);
  },
  function* (composer) {
    composer.slide(1);
    composer.vibrato({ depth: 252, halfCycleSteps: 2 });
    yield composer.C8(24);
  },
  function* (composer) {
    yield composer.G4(24);
  },
]);
