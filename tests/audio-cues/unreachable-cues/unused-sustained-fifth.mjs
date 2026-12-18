import { archivedTrack } from '../archived-composer.mjs';

// Selector 19 of the original's table, which nothing requests (README.md).
export const unusedSustainedFifth = archivedTrack([
  function* (composer) {
    composer.slide(17);
    yield composer.G4(24);
  },
]);
