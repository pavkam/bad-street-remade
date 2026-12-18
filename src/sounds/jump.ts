import { track } from '../audio/index.js';

/** The player leaves the ground. */
export const jump = track([
  function* ({ play, glideTo }) {
    yield play('D2', 28);
    yield glideTo('E3', 1000, { cents: -34 });
  },
  function* ({ play }) {
    yield play('D1', 28);
    yield play('G2', 1000);
  },
]);
