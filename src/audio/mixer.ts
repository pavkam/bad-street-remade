import type { Channel } from './channel.js';
import { COARSE, LOWEST_PITCH } from './pitch.js';

export interface Mixer {
  readonly secondHeardLast: boolean;
  next(channels: readonly Channel[]): number | undefined;
}

/** The speaker plays one tone at a time. When both channels offer a pitch, they take turns. */
export function mixer(): Mixer {
  const firstHistory = { coarse: 0, fine: 0 };
  const secondHistory = { coarse: 0, fine: 0 };
  let secondHeardLast = false;

  return {
    get secondHeardLast(): boolean {
      return secondHeardLast;
    },

    next([first, second]): number | undefined {
      // Both channels advance their pitch history, even when only one is heard.
      const firstPitch = first && offer(first.heard, firstHistory);
      const secondPitch = second && offer(second.heard, secondHistory);

      if (secondPitch !== undefined && (firstPitch === undefined || !secondHeardLast)) {
        secondHeardLast = true;

        return secondPitch;
      }

      if (firstPitch !== undefined) {
        secondHeardLast = false;
      }

      return firstPitch;
    },
  };
}

/** The original speaker handles one change per tick. The pitch band, the fine
 * adjustment and the attack of a note each get a separate turn, in that order. */
function offer(
  heard: Channel['heard'],
  last: { coarse: number; fine: number },
): number | undefined {
  const { pitch } = heard;

  if (pitch < LOWEST_PITCH) {
    return undefined;
  }

  const coarse = Math.floor(pitch / COARSE);
  const fine = pitch % COARSE;

  if (coarse !== last.coarse) {
    last.coarse = coarse;
  } else if (fine !== last.fine) {
    last.fine = fine;
  } else if (heard.struck) {
    heard.struck = false;
  } else {
    return undefined;
  }

  return pitch;
}
