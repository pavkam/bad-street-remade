import { glideTo, play, track } from '../audio/index.js';

/** The player leaves the ground. */
export const jump = track([
  function* () {
    yield play('D2', 28);
    yield glideTo('E3', 1000, { cents: -34 });
  },
  function* () {
    yield play('D1', 28);
    yield play('G2', 1000);
  },
]);
