import type { Channel } from './channel.js';
import { COARSE } from './pitch.js';

/** Tracks pitch changes and attacks independently for each part. */
export interface Mixer {
  /** Return one pitch per channel in synthesizer units, with zero for silence. */
  next(channels: readonly Channel[]): readonly number[];
}

/** Start a mix with no pitch history. Each part keeps its slot through rests and releases. */
export function mixer(): Mixer {
  const history: { coarse: number; fine: number }[] = [];

  return {
    next(channels): number[] {
      return channels.map(({ heard, playing }, index) => {
        if (!playing || heard.pitch === 0) {
          return 0;
        }

        const last = (history[index] ??= { coarse: 0, fine: 0 });

        return offer(heard, last) ?? 0;
      });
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
