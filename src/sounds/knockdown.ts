import { Track } from '../audio/index.js';

/** The player goes down. */
export const knockdown = new Track([
  function* (composer) {
    yield composer.hold(1);
    composer.vibrato({ depth: 48, halfCycleSteps: 3 });
    yield composer.DSharp4(12);
    yield composer.hold(4);
    yield composer.D4(12);
    yield composer.hold(4);
    yield composer.CSharp4(12);
    yield composer.hold(4);
    yield composer.C4(24, { tied: true });
    yield composer.C4(8, { tied: true });
    yield composer.C4(8);
  },
  function* (composer) {
    composer.vibrato({ depth: 48, halfCycleSteps: 3 });
    yield composer.FSharp4(12);
    yield composer.hold(4);
    yield composer.F4(12);
    yield composer.hold(4);
    yield composer.E4(12);
    yield composer.hold(4);
    yield composer.DSharp4(8);
    yield composer.DSharp4(8);
    yield composer.DSharp4(8);
    yield composer.DSharp4(8);
    yield composer.DSharp4(8);
    yield composer.hold(24);
  },
]);
