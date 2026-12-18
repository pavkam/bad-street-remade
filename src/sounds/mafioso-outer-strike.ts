import { Track } from '../audio/index.js';

/** The mafioso's outer strike. */
export const mafiosoOuterStrike = new Track([
  // Nothing to play.
  () => [],
  function* (composer) {
    composer.slide(21);
    yield composer.G13(3, { tied: true });
    yield composer.G12(9);
    yield composer.hold(12);
  },
]);
