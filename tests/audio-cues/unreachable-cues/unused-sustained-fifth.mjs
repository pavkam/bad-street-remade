import { Track } from '../../../dist/audio/index.js';

// Selector 19 of the original's table, which nothing requests (README.md).
export const unusedSustainedFifth = new Track([
  function* (composer) {
    composer.slide(17);
    yield composer.G4(24);
  },
]);
