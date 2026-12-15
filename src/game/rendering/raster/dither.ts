import { requiredAt } from '../../encoding.js';

/** A dither line repeats every four columns: the mask that takes a pixel column to its entry. */
export const DITHER_COLUMN_MASK = 3;

/** One line of a dither: the CGA colour (0 to 3) of each pixel column, by column mod 4. */
export type DitherRow = readonly [number, number, number, number];

/** A dither: its even screen lines, then its odd ones. */
export type Dither = readonly [DitherRow, DitherRow];

/** One colour everywhere. */
export function solid(color: number): Dither {
  return [
    [color, color, color, color],
    [color, color, color, color],
  ];
}

/** Two colours in a checkerboard: `first` on the even columns of even lines, swapped on odd lines. */
export function checker(first: number, second: number): Dither {
  return [
    [first, second, first, second],
    [second, first, second, first],
  ];
}

/**
 * A single `dot` on a `ground` colour in each four columns: at `column` on even lines and two
 * columns along on odd ones, so the dots form a diagonal lattice.
 */
export function speckle(dot: number, ground: number, column: 0 | 1): Dither {
  const line = (at: number): DitherRow => {
    const row: [number, number, number, number] = [ground, ground, ground, ground];

    row[at] = dot;

    return row;
  };

  return [line(column), line(column + 2)];
}

/**
 * Two colours on a `ground`, one at `column` and the other two columns along, each swapping with
 * the other on odd lines.
 */
export function stripes(first: number, second: number, ground: number, column: 0 | 1): Dither {
  const line = (a: number, b: number): DitherRow => {
    const row: [number, number, number, number] = [ground, ground, ground, ground];

    row[column] = a;
    row[column + 2] = b;

    return row;
  };

  return [line(first, second), line(second, first)];
}

/** A different pattern on even lines (`even`, by column) and odd lines (`odd`). */
export function lines(even: DitherRow, odd: DitherRow): Dither {
  return [even, odd];
}

/** The colour a dither gives the pixel at `pixel` on screen line `line`: odd lines take the second row. */
export function ditherPixel(dither: Dither, line: number, pixel: number): number {
  const [evenLine, oddLine] = dither;

  return requiredAt((line & 1) === 0 ? evenLine : oddLine, pixel & DITHER_COLUMN_MASK);
}
