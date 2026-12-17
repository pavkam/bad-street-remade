import { Track } from '../audio/index.js';

/** The granny throws her purse. */
export const grannyProjectile = new Track([
  function* (composer) {
    yield composer.G4(2);
    composer.slide(17);
    yield composer.G4(2, { tied: true });
    yield composer.G5(6, { tied: true });
    yield composer.G3(48);
  },
  function* (composer) {
    composer.slide(12);
    yield composer.G5(2, { tied: true });
    yield composer.G6(6, { tied: true });
    yield composer.G4(48);
  },
]);
