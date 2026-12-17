import { Track } from '../audio/index.js';

/** The player strikes forward. */
export const forwardStrike = new Track([
  function* (composer) {
    composer.vibrato({ depth: 9, halfCycleSteps: 4 });
    yield composer.C2(48, { tied: true });
    yield composer.C2(48);
  },
  function* (composer) {
    composer.slide(1);
    composer.vibrato({ depth: 252, halfCycleSteps: 2 });
    yield composer.C9(48, { tied: true });
    yield composer.C9(48);
  },
  function* (composer) {
    yield composer.G4(48, { tied: true });
    yield composer.G4(48);
  },
]);
