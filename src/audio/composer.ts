import type { Beat, BeatOptions, Composer, Pitch, Vibrato } from './index.js';

const PITCHES: readonly Pitch[] = [
  'C',
  'CSharp',
  'D',
  'DSharp',
  'E',
  'F',
  'FSharp',
  'G',
  'GSharp',
  'A',
  'ASharp',
  'B',
];
/** The octaves there are (`Octave`). */
const OCTAVES = 16;

/** The composer of one voice: it remembers the slide and the vibrato, and gives them to every beat it makes. */
export function createComposer(): Composer {
  let slide: number | undefined;
  let vibrato: Vibrato | undefined;

  const writes =
    (sounds: Beat['sounds']) =>
    (steps: number, { tied = false }: BeatOptions = {}): Beat => {
      if (!Number.isInteger(steps) || steps < 1) {
        throw new RangeError(
          `A beat lasts a whole number of steps, at least one: ${String(steps)}`,
        );
      }

      return { sounds, steps, tied, slide, vibrato };
    };

  const notes = Object.fromEntries(
    PITCHES.flatMap((pitch) =>
      Array.from({ length: OCTAVES }, (_, octave) => [
        `${pitch}${String(octave)}`,
        writes({ pitch, octave }),
      ]),
    ),
  ) as Omit<Composer, 'hold' | 'rest' | 'slide' | 'vibrato' | 'plain'>;

  return {
    ...notes,
    hold: writes('hold'),
    rest: writes('rest'),
    slide(speed) {
      slide = speed;
    },
    vibrato(next) {
      vibrato = next;
    },
    plain() {
      slide = undefined;
      vibrato = undefined;
    },
  };
}
