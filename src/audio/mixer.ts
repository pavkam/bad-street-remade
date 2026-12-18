import { ok } from '../utils.js';
import type { Channel } from './channel.js';
import { COARSE, PITCH_RANGE } from './pitch.js';
import { validateArray, validateInteger, validateObject } from './validation.js';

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
      validateArray(channels, 'Mixer channels');

      // Check the whole frame before consuming any attacks.
      for (const channel of channels) {
        validateObject(channel, 'Mixer channel');
        validateObject(channel.heard, 'Channel output');

        if (typeof channel.playing !== 'boolean' || typeof channel.heard.struck !== 'boolean') {
          throw new TypeError('Invalid channel state');
        }

        validateInteger(channel.heard.pitch, 'Channel pitch', 0, PITCH_RANGE - 1);
      }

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

  ok(pitch > 0, 'Only sounding channels can offer a pitch');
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
