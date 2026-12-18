import type { Note, Pitch } from './index.js';
import { validateInteger, validateNumber } from './validation.js';

const HIGHEST_OCTAVE = 15;
const CENTS_PER_OCTAVE = 1200;

/** Number of distinct pitch units before a sweep wraps back to zero. */
export const PITCH_RANGE = 65536;

/** Frequency in hertz of one pitch unit on the measured scale. */
export const HERTZ_PER_UNIT = 0.061133012491096164;

/** Width of a coarse pitch step in the original speaker, in pitch units. */
export const COARSE = 256;

/** The pitch of each note in octave 0. */
export const NOTES: Readonly<Record<Pitch, number>> = {
  C: 268,
  CSharp: 284,
  D: 301,
  DSharp: 318,
  E: 337,
  F: 358,
  FSharp: 379,
  G: 401,
  GSharp: 425,
  A: 451,
  ASharp: 477,
  B: 506,
};

/** Split a note into pitch and octave, treating `C#4` and `CSharp4` alike. */
export function parseNote(note: Note): { pitch: Pitch; octave: number } {
  if (typeof note !== 'string') {
    throw new TypeError('A note must be a string');
  }

  const match = /^([A-G](?:#|Sharp)?)([0-9]|1[0-5])$/.exec(note);
  const pitch = match?.[1]?.replace('#', 'Sharp');

  if (!match || !pitch || !Object.hasOwn(NOTES, pitch)) {
    throw new RangeError(`Unknown note: ${note}`);
  }

  return { pitch: pitch as Pitch, octave: Number(match[2]) };
}

/** Fold a rising or falling pitch into the range from zero through `PITCH_RANGE - 1`. */
export function wrap(pitch: number): number {
  validateInteger(pitch, 'Pitch', Number.MIN_SAFE_INTEGER);

  return ((pitch % PITCH_RANGE) + PITCH_RANGE) % PITCH_RANGE;
}

/** Double an octave-zero pitch for each octave, wrapping at the top of the range. */
export function atOctave(pitch: number, octave: number): number {
  validateInteger(pitch, 'Base pitch');
  validateInteger(octave, 'Octave', 0, HIGHEST_OCTAVE);

  return wrap(pitch * 2 ** octave);
}

/** Tune relative to the measured pitch, rounding only once to the speaker's resolution. */
export function tuned(pitch: Pitch, octave: number, cents: number): number {
  if (typeof pitch !== 'string' || !Object.hasOwn(NOTES, pitch)) {
    throw new RangeError('Unknown pitch');
  }

  validateNumber(cents, 'Note tuning');
  const base = atOctave(NOTES[pitch], octave);

  const value = Math.round(base * 2 ** (cents / CENTS_PER_OCTAVE));

  if (!Number.isSafeInteger(value)) {
    throw new RangeError('Note tuning exceeds the pitch range');
  }

  return wrap(value);
}
