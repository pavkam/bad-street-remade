/** Named immutable rules used directly by their subsystem. */

/** One line of a dither pattern: the CGA colour (0 to 3) of each pixel column, by column mod 4. */
export type DitherRow = readonly [number, number, number, number];

/**
 * The EGA ink (0 to 15) each sprite palette index paints. The original stored each as a byte with
 * the ink in both nibbles (palette 1 is 0x66); the two pixels of that byte were always equal.
 */
export const EGA_SPRITE_INKS = [0, 6, 5, 0, 2, 4, 9, 12, 11, 14, 13, 15, 10, 8, 7, 1] as const;

/**
 * The CGA dither of each sprite palette index: two lines of four pixels. A span on a line takes
 * line `(bottomLine + row) mod 2`, so neighbouring lines of a stretched sprite interleave.
 */
export const CGA_SPRITE_DITHER: readonly (readonly [DitherRow, DitherRow])[] = [
  [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  [
    [2, 0, 1, 0],
    [1, 0, 2, 0],
  ],
  [
    [0, 1, 1, 1],
    [1, 1, 0, 1],
  ],
  [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  [
    [0, 2, 0, 2],
    [2, 0, 2, 0],
  ],
  [
    [2, 0, 0, 0],
    [0, 0, 2, 0],
  ],
  [
    [0, 2, 0, 3],
    [0, 3, 0, 2],
  ],
  [
    [3, 0, 3, 0],
    [0, 3, 0, 3],
  ],
  [
    [0, 3, 0, 0],
    [0, 0, 0, 3],
  ],
  [
    [1, 2, 1, 2],
    [2, 1, 2, 1],
  ],
  [
    [3, 1, 1, 1],
    [1, 1, 3, 1],
  ],
  [
    [1, 1, 1, 1],
    [1, 1, 1, 1],
  ],
  [
    [3, 2, 3, 2],
    [2, 3, 2, 3],
  ],
  [
    [2, 2, 2, 2],
    [2, 2, 2, 2],
  ],
  [
    [3, 1, 3, 1],
    [1, 3, 1, 3],
  ],
  [
    [3, 3, 3, 3],
    [3, 3, 3, 3],
  ],
];

/**
 * The CGA dither of each tile colour (0 to 15) on even and on odd screen lines. The odd line
 * entries come from the original's second half of the lookup (colour + 16).
 */
export const CGA_TILE_DITHER: readonly (readonly [DitherRow, DitherRow])[] = [
  [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  [
    [3, 3, 3, 3],
    [3, 3, 3, 3],
  ],
  [
    [0, 2, 0, 2],
    [2, 0, 2, 0],
  ],
  [
    [1, 1, 1, 1],
    [1, 1, 1, 1],
  ],
  [
    [0, 1, 0, 1],
    [2, 0, 2, 0],
  ],
  [
    [1, 1, 1, 1],
    [1, 1, 1, 1],
  ],
  [
    [2, 2, 2, 2],
    [2, 2, 2, 2],
  ],
  [
    [3, 3, 3, 3],
    [3, 3, 3, 3],
  ],
  [
    [1, 1, 1, 1],
    [1, 1, 1, 1],
  ],
  [
    [2, 2, 2, 2],
    [0, 0, 0, 0],
  ],
  [
    [3, 2, 3, 2],
    [2, 3, 2, 3],
  ],
  [
    [2, 2, 2, 2],
    [2, 2, 2, 2],
  ],
  [
    [1, 1, 1, 1],
    [1, 1, 1, 1],
  ],
  [
    [1, 3, 1, 3],
    [3, 1, 3, 1],
  ],
  [
    [1, 3, 1, 3],
    [3, 1, 3, 1],
  ],
  [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
];
