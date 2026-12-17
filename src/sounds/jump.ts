import { Track } from '../audio/index.js';

/** The player leaves the ground. */
export const jump = new Track([
  function* (composer) {
    composer.slide(5);
    yield composer.D2(1, { tied: true });
    yield composer.G3(36);
  },
  function* (composer) {
    composer.slide(3);
    yield composer.D5(1, { tied: true });
    yield composer.G6(36);
  },
  function* (composer) {
    yield composer.D1(1, { tied: true });
    yield composer.G2(36);
  },
]);
