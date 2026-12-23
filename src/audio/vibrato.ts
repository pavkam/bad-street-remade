import { ok, validateInteger, validateObject } from '../utils.js';
import type { Instruction } from './index.js';
import { COARSE, PITCH_RANGE, wrap } from './pitch.js';

type Settings = NonNullable<Instruction['vibrato']>;

/** The pitch and phase of one channel's vibrato across successive instructions. */
export interface Vibrato {
  /** Current pitch of the wave. */
  readonly pitch: number;
  /** Move the wave along with a gliding pitch. */
  follow(pitch: number, settings: Settings): void;
  /** Set the centre of the swing, preserving phase across whole coarse pitch steps. */
  swingAround(note: number, settings: Settings): void;
  /** Advance the wave by one step. */
  step(settings: Settings): void;
}

/** Start a vibrato whose first note sets the pitch and direction. */
export function vibrato(): Vibrato {
  let pitch = 0;
  let lastNote: number | undefined;
  let stepsLeft = 0;
  let rising = false;
  let active: Settings | undefined;

  // A channel passes the same immutable settings throughout a note. Direct callers
  // and handwritten parts can supply new settings at any point in the wave.
  function use(settings: Settings): void {
    if (active !== undefined && settings === active) {
      return;
    }

    validateObject(settings, 'settings');
    validateInteger(settings.halfCycleSteps, 'settings.halfCycleSteps', 1);
    validateInteger(settings.depth, 'settings.depth', 0, PITCH_RANGE - 1);

    active = settings;
  }

  function start(note: number, { halfCycleSteps }: Settings): void {
    ok(halfCycleSteps > 0, 'Vibrato needs a positive half cycle');
    lastNote = note;
    stepsLeft = Math.floor(halfCycleSteps / 2);
    rising = true;
  }

  return {
    get pitch(): number {
      return pitch;
    },

    follow(nextPitch: number, settings: Settings): void {
      validateInteger(nextPitch, 'nextPitch', 0, PITCH_RANGE - 1);

      use(settings);

      if (lastNote === undefined) {
        start(nextPitch, settings);
      }

      pitch = nextPitch;
    },

    swingAround(note: number, settings: Settings): void {
      validateInteger(note, 'note', 0, PITCH_RANGE - 1);

      use(settings);

      if (lastNote === undefined || (note - lastNote) % COARSE !== 0) {
        start(note, settings);
        pitch = note;
      }
    },

    step(settings: Settings): void {
      use(settings);
      ok(lastNote !== undefined, 'Set a pitch before advancing vibrato');
      const { depth, halfCycleSteps } = settings;

      ok(stepsLeft >= 0, 'Vibrato cannot start a step with a negative countdown');
      stepsLeft--;

      if (stepsLeft < 0) {
        stepsLeft = halfCycleSteps - 1;
        rising = !rising;
      }

      pitch = wrap(pitch + (rising ? depth : -depth));
    },
  };
}
