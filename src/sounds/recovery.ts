import { Track } from '../audio/index.js';

/** Someone recovers and appears again. */
export const recovery = new Track([
  function* (composer) {
    yield composer.hold(1);
    yield composer.hold(18);
    composer.vibrato({ depth: 64, halfCycleSteps: 2, stepped: true });
    yield composer.GSharp2(1, { tied: true });
    yield composer.B3(72);
    yield composer.hold(24);
  },
  function* (composer) {
    composer.slide(7);
    yield composer.D1(1, { tied: true });
    yield composer.A3(18);
    composer.slide(2);
    yield composer.C2(1, { tied: true });
    yield composer.B3(48, { tied: true });
    yield composer.B3(48);
  },
  function* (composer) {
    composer.slide(6);
    yield composer.C2(1, { tied: true });
    yield composer.G4(18);
    composer.slide(2);
    yield composer.C2(1, { tied: true });
    yield composer.B3(48, { tied: true });
    yield composer.B3(48);
  },
]);
