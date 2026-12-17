import { Track } from '../audio/index.js';

/** The player throws whom they held. */
export const heldStrikeFinale = new Track([
  function* (composer) {
    composer.slide(115);
    yield composer.G5(3);
    yield composer.G5(2, { tied: true });
    yield composer.G4(2);
    yield composer.G5(2, { tied: true });
    yield composer.G4(3);
    yield composer.G5(2, { tied: true });
    yield composer.G4(3);
    composer.plain();
    composer.vibrato({ depth: 9, halfCycleSteps: 4 });
    yield composer.C2(48, { tied: true });
    yield composer.C2(8);
  },
  function* (composer) {
    composer.slide(3);
    composer.vibrato({ depth: 40, halfCycleSteps: 4, stepped: true, begins: 'rising' });
    yield composer.F4(1, { tied: true });
    yield composer.F1(8, { tied: true });
    composer.plain();
    composer.slide(17);
    yield composer.F1(8);
    composer.slide(1);
    composer.vibrato({ depth: 252, halfCycleSteps: 2 });
    yield composer.C9(48, { tied: true });
    yield composer.C9(8);
  },
  function* (composer) {
    composer.slide(3);
    composer.vibrato({ depth: 40, halfCycleSteps: 4, stepped: true, begins: 'rising' });
    yield composer.D4(1, { tied: true });
    yield composer.D1(8, { tied: true });
    composer.plain();
    composer.slide(17);
    yield composer.D1(8);
    composer.plain();
    yield composer.G4(48, { tied: true });
    yield composer.G4(8);
  },
]);
