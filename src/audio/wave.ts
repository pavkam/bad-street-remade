import type { Beat } from './index.js';
import { COARSE, wrap } from './pitch.js';

type Vibrato = NonNullable<Beat['vibrato']>;

export interface Wave {
  readonly pitch: number;
  follow(pitch: number, vibrato: Vibrato): void;
  swingAround(note: number, vibrato: Vibrato): void;
  step(vibrato: Vibrato): boolean;
}

/** The wave of a vibrato. A voice keeps it from one note to the next. */
export function wave(): Wave {
  let pitch = 0;
  let lastNote: number | undefined;
  let stepsLeft = 0;
  let rising = false;

  function start(note: number, { halfCycleSteps, begins }: Vibrato): void {
    lastNote = note;
    stepsLeft = begins === undefined ? Math.floor(halfCycleSteps / 2) : halfCycleSteps;
    rising = begins !== 'falling';
  }

  return {
    get pitch(): number {
      return pitch;
    },

    /** A sliding pitch carries the wave along. */
    follow(nextPitch: number, vibrato: Vibrato): void {
      pitch = nextPitch;

      if (lastNote === undefined) {
        start(pitch, vibrato);
      }
    },

    /** A new note starts the wave again, unless it is a whole number of coarse steps from the last one. */
    swingAround(note: number, vibrato: Vibrato): void {
      if (lastNote === undefined || (note - lastNote) % COARSE !== 0) {
        pitch = note;
        start(note, vibrato);
      }
    },

    /** Moves the wave one step; whether the voice takes its pitch. */
    step({ depth, halfCycleSteps, stepped = false }: Vibrato): boolean {
      stepsLeft--;

      if (stepsLeft < 0) {
        stepsLeft = halfCycleSteps - 1;
        rising = !rising;
      }

      pitch = wrap(pitch + (rising ? depth : -depth));

      return !stepped || stepsLeft === 0 || stepsLeft === Math.floor(halfCycleSteps / 2);
    },
  };
}
