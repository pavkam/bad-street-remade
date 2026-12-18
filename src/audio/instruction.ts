import type { GlideOptions, Instruction, Note, NoteOptions, VibratoOptions } from './index.js';
import { parseNote, PITCH_RANGE } from './pitch.js';
import { STEPS_PER_SECOND, stepsFor } from './time.js';
import { validateBoolean, validateInteger, validateNumber, validateObject } from '../utils.js';

// Leave room for the distance between the two pitches at either end of the glide.
const MAX_WRAPS = Math.floor(Number.MAX_SAFE_INTEGER / PITCH_RANGE);

function validateVibrato(settings: VibratoOptions): void {
  validateObject(settings, 'settings');
  validateInteger(settings.depth, 'settings.depth', 0, PITCH_RANGE - 1);

  if (settings.stepped !== undefined) {
    validateBoolean(settings.stepped, 'settings.stepped');
  }

  if (settings.begins !== undefined && !['rising', 'falling'].includes(settings.begins)) {
    throw new RangeError('Vibrato must begin rising or falling');
  }

  validateNumber(settings.periodMs, 'settings.periodMs');

  if (settings.periodMs <= 0) {
    throw new RangeError('Vibrato period must be positive');
  }

  if (settings.pull !== undefined) {
    validateInteger(settings.pull, 'settings.pull');
  }
}

function validateWraps(wraps: number): void {
  validateInteger(wraps, 'wraps', -MAX_WRAPS, MAX_WRAPS);
}

/**
 * Parts may yield handwritten instructions. Check them before the channel changes pitch or
 * starts counting down, so invalid durations cannot skip a note or stall the sequence.
 */
export function validateInstruction(instruction: Instruction): void {
  validateObject(instruction, 'instruction');
  validateInteger(instruction.steps, 'instruction.steps', 1);
  validateNumber(instruction.cents, 'instruction.cents');
  validateBoolean(instruction.tied, 'instruction.tied');

  if (instruction.sounds !== 'rest' && instruction.sounds !== 'hold') {
    validateObject(instruction.sounds, 'instruction.sounds');
  }

  if (instruction.settle !== undefined) {
    if (instruction.sounds !== 'hold') {
      throw new TypeError('Only a hold can settle on a note');
    }

    validateObject(instruction.settle, 'instruction.settle');
  }

  const { slide, glide, steps } = instruction;

  if (slide !== undefined) {
    validateInteger(slide, 'slide');
  }

  if (glide !== undefined) {
    validateObject(glide, 'glide');
    validateNumber(glide.steps, 'glide.steps');
    validateWraps(glide.wraps);

    if (glide.steps <= 0 || glide.steps > steps) {
      throw new RangeError('A glide must finish within its instruction');
    }
  }
}

function instruction(
  sounds: Instruction['sounds'],
  milliseconds: number,
  options: NoteOptions = {},
): Instruction {
  validateObject(options, 'options');

  const { legato = false, cents = 0, vibrato } = options;

  validateNumber(cents, 'cents');
  validateBoolean(legato, 'legato');

  if (vibrato !== undefined) {
    validateVibrato(vibrato);
  }

  return {
    sounds,
    cents,
    steps: stepsFor(milliseconds),
    tied: legato,
    slide: vibrato?.pull,
    vibrato: vibrato && {
      depth: vibrato.depth,
      halfCycleSteps: stepsFor(vibrato.periodMs / 2),
      ...(vibrato.stepped && { stepped: true }),
      ...(vibrato.begins && { begins: vibrato.begins }),
    },
  };
}

/** Strike a note for the given number of milliseconds, with optional tuning and vibrato. */
export function play(note: Note, milliseconds: number, options?: NoteOptions): Instruction {
  return instruction(parseNote(note), milliseconds, options);
}

/** Glide from the current pitch to the target. Use `overMs` to arrive before the instruction ends. */
export function glideTo(note: Note, milliseconds: number, options: GlideOptions = {}): Instruction {
  const next = play(note, milliseconds, options);
  const { overMs, wraps = 0 } = options;

  validateWraps(wraps);

  if (overMs !== undefined) {
    validateNumber(overMs, 'overMs');

    if (overMs <= 0 || overMs > milliseconds) {
      throw new RangeError('A glide must finish within its duration');
    }
  }

  // Early arrivals can fall between steps. Keep the fractional time for the slope.
  const steps =
    overMs === undefined ? next.steps : Math.min(next.steps, (overMs * STEPS_PER_SECOND) / 1000);

  return { ...next, glide: { steps, wraps } };
}

/** Continue a note or silence. The optional `on` changes the target without a new attack. */
export function hold(
  milliseconds: number,
  options: NoteOptions & { readonly on?: Note } = {},
): Instruction {
  const next = instruction('hold', milliseconds, options);
  const { on } = options;

  return on === undefined ? next : { ...next, settle: parseNote(on) };
}

/** Keep this part silent for the given number of milliseconds. */
export function rest(milliseconds: number): Instruction {
  return instruction('rest', milliseconds);
}
