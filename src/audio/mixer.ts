import type { Channel } from './channel.js';
import { outlet } from './outlet.js';

export interface Mixer {
  readonly secondHeardLast: boolean;
  next(voices: readonly Channel[]): number | undefined;
}

/** What the output is asked for: one tone at a time, so the two voices take turns. */
export function mixer(): Mixer {
  const firstOutlet = outlet();
  const secondOutlet = outlet();
  let secondHeardLast = false;

  return {
    get secondHeardLast(): boolean {
      return secondHeardLast;
    },

    /** The pitch to ask for now, or nothing. */
    next([first, second]: readonly Channel[]): number | undefined {
      const firstPitch = first && firstOutlet(first.heard);
      const secondPitch = second && secondOutlet(second.heard);
      const useSecond = secondPitch !== undefined && (firstPitch === undefined || !secondHeardLast);
      const pitch = useSecond ? secondPitch : firstPitch;

      if (pitch !== undefined) {
        secondHeardLast = useSecond;
      }

      return pitch;
    },
  };
}
