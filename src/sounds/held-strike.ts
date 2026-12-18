import { Track } from '../audio/index.js';

/** The player holds someone up. It plays until the hold is over, which ends it. */
export const heldStrike = new Track([
  function* (composer) {
    composer.slide(115);

    for (;;) {
      yield composer.G5(2);
    }
  },
  function* (composer) {
    composer.slide(17);
    yield composer.rest(1, { tied: true });

    for (;;) {
      yield composer.G2(48, { tied: true });
    }
  },
]);
