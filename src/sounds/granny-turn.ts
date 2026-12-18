import { track } from '../audio/index.js';

/** The granny turns. */
export const grannyTurn = track([
  function* ({ play, glideTo, hold }) {
    yield play('G13', 83, { legato: true });
    yield glideTo('D#6', 250, { cents: 10.85, wraps: -3 });
    yield hold(167, { on: 'G12' });
  },
]);
