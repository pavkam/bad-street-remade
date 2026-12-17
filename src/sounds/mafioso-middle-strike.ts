import { Track } from '../audio/index.js';

/** The mafioso's middle strike. */
export const mafiosoMiddleStrike = new Track([
  // Nothing to play.
  () => [],
  function* (composer) {
    composer.slide(21);
    yield composer.G5(3);
    yield composer.hold(12);
    yield composer.hold(2);
  },
  function* (composer) {
    composer.slide(52);
    composer.vibrato({ depth: 255, halfCycleSteps: 2, begins: 'rising' });
    yield composer.ASharp5(2, { tied: true });
    yield composer.ASharp6(3, { tied: true });
    yield composer.ASharp5(3, { tied: true });
    yield composer.hold(9);
  },
]);
