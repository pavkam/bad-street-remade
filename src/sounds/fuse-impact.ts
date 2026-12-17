import { Track } from '../audio/index.js';

/** The bomb goes off, or the motorcycle crashes. */
export const fuseImpact = new Track([
  function* (composer) {
    yield composer.G4(48, { tied: true });
    yield composer.G4(48);
  },
  function* (composer) {
    yield composer.G5(48, { tied: true });
    yield composer.G5(48);
  },
  function* (composer) {
    yield composer.G1(48, { tied: true });
    yield composer.G1(48);
  },
]);
