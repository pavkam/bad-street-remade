import { glideTo, hold, play, track } from '../audio/index.js';

/** The mafioso's outer strike. */
export const mafiosoOuterStrike = track([
  // Nothing to play.
  () => [],
  function* () {
    yield play('G13', 83, { legato: true });
    yield glideTo('D#6', 250, { cents: 10.85, wraps: -3 });
    yield hold(333, { on: 'G12' });
  },
]);
