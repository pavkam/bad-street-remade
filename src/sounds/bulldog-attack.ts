import { Track } from '../audio/index.js';

/** The bulldog barks as it attacks. */
export const bulldogAttack = new Track([
  function* (composer) {
    composer.slide(3);
    composer.vibrato({ depth: 160, halfCycleSteps: 2, begins: 'falling' });
    yield composer.C2(4);
    yield composer.hold(2);
  },
  function* (composer) {
    yield composer.G1(4);
    yield composer.hold(2);
  },
]);
