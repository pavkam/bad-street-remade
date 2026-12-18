import { track } from '../audio/index.js';

/** The player punches. */
export const punch = track([
  function* ({ play, glideTo }) {
    yield play('G6', 56, { legato: true });
    yield glideTo('G6', 222, { cents: -45.94 });
  },
]);
