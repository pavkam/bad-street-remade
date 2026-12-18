import type { Channel } from './channel.js';
import { COARSE, LOWEST_PITCH } from './pitch.js';

/**
 * What the output was last asked for by one voice. A voice asks again only for something new, one thing a
 * tick: first another coarse step, then the pitch within it, then the note that is still struck.
 */
export function outlet(): (heard: Channel['heard']) => number | undefined {
  let lastCoarse = 0;
  let lastFine = 0;

  return (heard) => {
    const { pitch } = heard;

    if (pitch < LOWEST_PITCH) {
      return undefined;
    }

    const coarse = Math.floor(pitch / COARSE);
    const fine = pitch % COARSE;

    if (coarse !== lastCoarse) {
      lastCoarse = coarse;
    } else if (fine !== lastFine) {
      lastFine = fine;
    } else if (heard.struck) {
      heard.struck = false;
    } else {
      return undefined;
    }

    return pitch;
  };
}
