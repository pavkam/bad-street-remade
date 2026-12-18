import { ok } from '../utils.js';
import type { Instruction, VibratoOptions } from './index.js';
import { COARSE, PITCH_RANGE, wrap } from './pitch.js';
import { validateInteger, validateObject } from './validation.js';

type Settings = NonNullable<Instruction['vibrato']>;

/** Validate the wave settings shared by written notes and playing channels. */
export function validateVibrato(
  settings: Pick<VibratoOptions, 'depth' | 'stepped' | 'begins'>,
): void {
  validateObject(settings, 'Vibrato');
  validateInteger(settings.depth, 'Vibrato depth', 0, PITCH_RANGE - 1);

  if (settings.stepped !== undefined && typeof settings.stepped !== 'boolean') {
    throw new TypeError('Stepped vibrato must be a boolean');
  }

  if (settings.begins !== undefined && !['rising', 'falling'].includes(settings.begins)) {
    throw new RangeError('Vibrato must begin rising or falling');
  }
}

function validateSettings(settings: Settings): void {
  validateVibrato(settings);
  validateInteger(settings.halfCycleSteps, 'Vibrato half cycle', 1);
}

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
      validateInteger(nextPitch, 'Gliding pitch', 0, PITCH_RANGE - 1);
      validateSettings(settings);
      pitch = nextPitch;

      if (lastNote === undefined) {
        start(pitch, settings);
      }
    },

    swingAround(note: number, settings: Settings): void {
      validateInteger(note, 'Vibrato pitch', 0, PITCH_RANGE - 1);
      validateSettings(settings);

      if (lastNote === undefined || (note - lastNote) % COARSE !== 0) {
        pitch = note;
        start(note, settings);
      }
    },

    step(settings: Settings): boolean {
      validateSettings(settings);

      if (lastNote === undefined) {
        throw new Error('Set a pitch before advancing vibrato');
      }

      const { depth, halfCycleSteps, stepped = false } = settings;

      ok(stepsLeft >= 0, 'Vibrato cannot start a step with a negative countdown');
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
