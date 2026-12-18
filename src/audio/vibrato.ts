import type { Instruction } from './index.js';
import { COARSE, wrap } from './pitch.js';

type Settings = NonNullable<Instruction['vibrato']>;

/** The pitch and phase of one channel's vibrato across successive instructions. */
export interface Vibrato {
  /** Current pitch of the wave, including changes between audible steps. */
  readonly pitch: number;
  /** Move the wave along with a gliding pitch. */
  follow(pitch: number, settings: Settings): void;
  /** Set the centre of the swing, preserving phase across whole coarse pitch steps. */
  swingAround(note: number, settings: Settings): void;
  /** Advance the wave and report whether the channel should use the new pitch. */
  step(settings: Settings): boolean;
}

/** Start a vibrato whose first note sets the pitch and direction. */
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

    follow(nextPitch: number, settings: Settings): void {
      pitch = nextPitch;

      if (lastNote === undefined) {
        start(pitch, settings);
      }
    },

    swingAround(note: number, settings: Settings): void {
      if (lastNote === undefined || (note - lastNote) % COARSE !== 0) {
        pitch = note;
        start(note, settings);
      }
    },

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
