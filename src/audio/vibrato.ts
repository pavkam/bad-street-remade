import type { Instruction } from './index.js';
import { COARSE, wrap } from './pitch.js';

type Settings = NonNullable<Instruction['vibrato']>;

export interface Vibrato {
  readonly pitch: number;
  follow(pitch: number, settings: Settings): void;
  swingAround(note: number, settings: Settings): void;
  step(settings: Settings): boolean;
}

/** A channel carries the phase of its vibrato across notes. */
export function vibrato(): Vibrato {
  let pitch = 0;
  let lastNote: number | undefined;
  let stepsLeft = 0;
  let rising = false;

  function start(note: number, { halfCycleSteps, begins }: Settings): void {
    lastNote = note;
    stepsLeft = begins === undefined ? Math.floor(halfCycleSteps / 2) : halfCycleSteps;
    rising = begins !== 'falling';
  }

  return {
    get pitch(): number {
      return pitch;
    },

    /** A sliding pitch carries the wave along. */
    follow(nextPitch: number, settings: Settings): void {
      pitch = nextPitch;

      if (lastNote === undefined) {
        start(pitch, settings);
      }
    },

    /** A new note starts the wave again, unless it is a whole number of coarse steps from the last one. */
    swingAround(note: number, settings: Settings): void {
      if (lastNote === undefined || (note - lastNote) % COARSE !== 0) {
        pitch = note;
        start(note, settings);
      }
    },

    /** Advance the vibrato and report whether the channel takes its pitch. */
    step({ depth, halfCycleSteps, stepped = false }: Settings): boolean {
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
