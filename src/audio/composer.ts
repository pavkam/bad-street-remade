import type { Beat, Composer, NoteOptions } from './index.js';
import { parseNote } from './pitch.js';
import { STEPS_PER_SECOND, stepsFor } from './time.js';

function beat(
  sounds: Beat['sounds'],
  milliseconds: number,
  { legato = false, cents = 0, vibrato }: NoteOptions = {},
): Beat {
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

/** Every instruction describes its own sound. Constructing it never changes the next one. */
export function composer(): Composer {
  return {
    play(note, milliseconds, options) {
      return beat(parseNote(note), milliseconds, options);
    },
    glideTo(note, milliseconds, { overMs, wraps = 0, ...options } = {}) {
      const next = beat(parseNote(note), milliseconds, options);

      if (!Number.isSafeInteger(wraps)) {
        throw new RangeError('A glide must cross a whole number of pitch ranges');
      }

      if (overMs !== undefined && (!(overMs > 0) || overMs > milliseconds)) {
        throw new RangeError('A glide must finish within its duration');
      }

      // Early arrivals can fall between steps. Keep the fractional time for the slope.
      const steps =
        overMs === undefined
          ? next.steps
          : Math.min(next.steps, (overMs * STEPS_PER_SECOND) / 1000);

      return { ...next, glide: { steps, wraps } };
    },
    hold(milliseconds, { on, ...options } = {}) {
      const next = beat('hold', milliseconds, options);

      return on === undefined ? next : { ...next, settle: parseNote(on) };
    },
    rest(milliseconds) {
      return beat('rest', milliseconds);
    },
  };
}
