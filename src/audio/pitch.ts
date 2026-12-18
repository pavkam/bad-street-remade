import type { Note, Pitch } from './index.js';

/*
 * Pitches are whole numbers of one small unit, from 0 up to PITCH_RANGE, where they wrap round: a slide that
 * leaves at one end comes back at the other, which is heard in the falling effects. COARSE units are one
 * coarse step; what is below LOWEST_PITCH is not heard. These are what one hears of the original's speaker.
 */
const CENTS_PER_OCTAVE = 1200;

export const PITCH_RANGE = 65536;

export const HERTZ_PER_UNIT = 0.061133012491096164;
export const COARSE = 256;
export const LOWEST_PITCH = 768;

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

export function parseNote(note: Note): { pitch: Pitch; octave: number } {
  const match = /^([A-G](?:#|Sharp)?)([0-9]|1[0-5])$/.exec(note);
  const pitch = match?.[1]?.replace('#', 'Sharp');

  if (!match || !pitch || !Object.hasOwn(NOTES, pitch)) {
    throw new RangeError(`Unknown note: ${note}`);
  }

  return { pitch: pitch as Pitch, octave: Number(match[2]) };
}

export function wrap(pitch: number): number {
  return ((pitch % PITCH_RANGE) + PITCH_RANGE) % PITCH_RANGE;
}

export function atOctave(pitch: number, octave: number): number {
  return wrap(pitch * 2 ** octave);
}

/** Tune relative to the measured pitch, rounding only once to the speaker's resolution. */
export function tuned(pitch: Pitch, octave: number, cents: number): number {
  const base = atOctave(NOTES[pitch], octave);

  const value = Math.round(base * 2 ** (cents / CENTS_PER_OCTAVE));

  if (!Number.isSafeInteger(value)) {
    throw new RangeError('Note tuning exceeds the pitch range');
  }

  return wrap(value);
}
