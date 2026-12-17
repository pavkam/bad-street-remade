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
    for (;;) {
      yield composer.G4(2);
      yield composer.hold(3);
      yield composer.F3(2);
      yield composer.hold(2);
      yield composer.F1(2);
      yield composer.C4(2);
      yield composer.hold(1);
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
