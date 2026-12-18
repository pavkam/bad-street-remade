import { archivedTrack } from '../archived-composer.mjs';

// Selector 13 of the original's table, which nothing requests (README.md).
export const unusedOctaveSweep = archivedTrack([
  function* (composer) {
    composer.slide(21);
    yield composer.G9(2, { tied: true });
    yield composer.G13(2, { tied: true });
    yield composer.G9(12);
  },
]);
