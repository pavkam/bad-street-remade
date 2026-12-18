import { track } from '../audio/index.js';

/** The granny throws her purse. */
export const grannyProjectile = track([
  function* (composer) {
    yield composer.G4(2);
    composer.slide(17);
    yield composer.G4(2, { tied: true });
    yield composer.G5(6, { tied: true });
    yield composer.G3(48);
  },
]);
