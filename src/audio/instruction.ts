import type { GlideOptions, Instruction, Note, NoteOptions } from './index.js';
import { parseNote } from './pitch.js';
import { STEPS_PER_SECOND, stepsFor } from './time.js';

function instruction(
  sounds: Instruction['sounds'],
  milliseconds: number,
  { legato = false, cents = 0, vibrato }: NoteOptions = {},
): Instruction {
  if (!Number.isFinite(cents)) {
    throw new RangeError('Note tuning must be finite');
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
export function glideTo(
  note: Note,
  milliseconds: number,
  { overMs, wraps = 0, ...options }: GlideOptions = {},
): Instruction {
  const next = play(note, milliseconds, options);

  if (!Number.isSafeInteger(wraps)) {
    throw new RangeError('A glide must cross a whole number of pitch ranges');
  }

  if (overMs !== undefined && (!(overMs > 0) || overMs > milliseconds)) {
    throw new RangeError('A glide must finish within its duration');
  }

  // Early arrivals can fall between steps. Keep the fractional time for the slope.
  const steps =
    overMs === undefined ? next.steps : Math.min(next.steps, (overMs * STEPS_PER_SECOND) / 1000);

  return { ...next, glide: { steps, wraps } };
}

/** Continue a note or silence. The optional `on` changes the target without a new attack. */
export function hold(
  milliseconds: number,
  { on, ...options }: NoteOptions & { readonly on?: Note } = {},
): Instruction {
  const next = instruction('hold', milliseconds, options);

  return on === undefined ? next : { ...next, settle: parseNote(on) };
}

/** Keep this part silent for the given number of milliseconds. */
export function rest(milliseconds: number): Instruction {
  return instruction('rest', milliseconds);
}
