import type { Beat, Instrument, Pitch, Voice } from '../audio/index.js';

/** `C#4/8`, `hold/8`, and either with a `~` behind it: what one word of `notes` can be. */
const WORD = /^(?:([A-G]#?)([0-7])|hold)\/([1-9]\d*)(~?)$/;
/** The notes there is no key for: they are written E, F, B and C. */
const NO_SHARP = /^[BE]#/;

/**
 * A line of music, its beats with a space between them: `C#4/8` is C sharp in octave 4 for eight steps,
 * `hold/8` holds the note before it (or the silence after it) for eight more, and a `~` ties either to the next one.
 */
export function notes(line: string): readonly Beat[] {
  return line.trim().split(/\s+/).map(beat);
}

function beat(word: string): Beat {
  const [, pitch, octave, steps, tie] = WORD.exec(word) ?? [];

  if (steps === undefined || NO_SHARP.test(word)) {
    throw new SyntaxError(
      `"${word}" is not a note: write C#4/8, hold/8 or, tied to the next, C#4/8~`,
    );
  }

  const length = { steps: Number(steps), tied: tie === '~' };

  return pitch === undefined
    ? { kind: 'hold', ...length }
    : { kind: 'note', pitch: pitch as Pitch, octave: Number(octave), ...length };
}

/** A voice with nothing to play. */
export const silent: Voice = () => [];

/** The beat that gives a voice this instrument; `instrument()` plays the notes as they are written. */
export function instrument(settings: Instrument = {}): Beat {
  return { kind: 'instrument', instrument: settings };
}
