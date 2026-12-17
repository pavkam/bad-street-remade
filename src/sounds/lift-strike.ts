import { Track } from '../audio/index.js';

/** The player lifts someone. */
export const liftStrike = new Track([
  function* (composer) {
    yield composer.hold(3);
    yield composer.C0(24);
    yield composer.hold(12);
  },
  function* (composer) {
    composer.slide(3);
    composer.vibrato({ depth: 254, halfCycleSteps: 4, stepped: true, begins: 'rising' });
    yield composer.D3(1, { tied: true });
    yield composer.A2(24);
  },
  function* (composer) {
    composer.slide(3);
    composer.vibrato({ depth: 254, halfCycleSteps: 4, stepped: true, begins: 'rising' });
    yield composer.F3(1, { tied: true });
    yield composer.CSharp3(24);
  },
]);
