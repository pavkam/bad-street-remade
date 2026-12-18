import { archivedTrack } from '../archived-composer.mjs';

// Selector 5 of the original's table, which nothing requests (README.md).
export const unusedRisingSlide = archivedTrack([
  function* (composer) {
    yield composer.A1(24);
    yield composer.hold(12);
  },
  function* (composer) {
    composer.vibrato({ depth: 79, halfCycleSteps: 4 });
    yield composer.G4(24);
    yield composer.hold(12);
  },
  function* (composer) {
    composer.slide(3);
    composer.vibrato({ depth: 20, halfCycleSteps: 2 });
    yield composer.D2(1, { tied: true });
    yield composer.G4(36);
  },
]);
