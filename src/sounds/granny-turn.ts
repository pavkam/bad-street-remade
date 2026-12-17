import { Track } from '../audio/index.js';

/** The granny turns. */
export const grannyTurn = new Track([
  function* (composer) {
    composer.slide(21);
    yield composer.G13(3, { tied: true });
    yield composer.G12(9);
    yield composer.hold(6);
  },
]);
