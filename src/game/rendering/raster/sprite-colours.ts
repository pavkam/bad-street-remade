import { checker, type Dither, solid, speckle, stripes } from './dither.js';

/** The game's EGA palette by name (the colours of `EGA_RGB`). */
export const Ink = {
  black: 0,
  white: 1,
  red: 2,
  cyan: 3,
  magenta: 4,
  green: 5,
  blue: 6,
  yellow: 7,
  lightRed: 8,
  brown: 9,
  lightRedAlt: 10,
  darkGrey: 11,
  lightGrey: 12,
  lightGreen: 13,
  lightBlue: 14,
  lightCyan: 15,
} as const;

/** A colour the scene draws with: one of the game's EGA inks (the CGA renderer maps it to a pattern). */
export type SceneColor = (typeof Ink)[keyof typeof Ink];

/** How one sprite colour is drawn in each profile. */
export interface SpriteColour {
  /**
   * The EGA ink. The original stored each as a byte with the ink in both nibbles; the two pixels
   * of that byte were always equal.
   */
  readonly ega: number;
  /**
   * The CGA dither: two lines of four pixels. A span on a line takes line
   * `(bottomLine + row) mod 2`, so neighbouring lines of a stretched sprite interleave. CGA
   * colours: 0 background, 1 cyan, 2 magenta, 3 white.
   */
  readonly cga: Dither;
}

/**
 * Every colour of a sprite BMP palette, named for what the sprite sheets show (the RGB each takes
 * in the BMP is the CGA_RGB colour of its EGA ink), in palette order: the first key is palette
 * index 0. Two pairs of entries look alike: `blackAlt` repeats black, and `lightRed` and
 * `lightRedAlt` are the same red with their own inks and dithers.
 */
export const SPRITE_COLOURS = {
  black: { ega: Ink.black, cga: solid(0) },
  blue: { ega: Ink.blue, cga: stripes(2, 1, 0, 0) }, // magenta and cyan streaks
  green: { ega: Ink.green, cga: speckle(0, 1, 0) }, // cyan with sparse background
  blackAlt: { ega: Ink.black, cga: solid(0) },
  red: { ega: Ink.red, cga: checker(0, 2) }, // magenta over background
  magenta: { ega: Ink.magenta, cga: speckle(2, 0, 0) }, // sparse magenta
  brown: { ega: Ink.brown, cga: stripes(2, 3, 0, 1) }, // magenta and white streaks
  lightGrey: { ega: Ink.lightGrey, cga: checker(3, 0) }, // white over background
  darkGrey: { ega: Ink.darkGrey, cga: speckle(3, 0, 1) }, // sparse white
  lightBlue: { ega: Ink.lightBlue, cga: checker(1, 2) }, // cyan and magenta
  lightGreen: { ega: Ink.lightGreen, cga: speckle(3, 1, 0) }, // cyan with sparse white
  lightCyan: { ega: Ink.lightCyan, cga: solid(1) },
  lightRedAlt: { ega: Ink.lightRedAlt, cga: checker(3, 2) }, // white and magenta
  lightRed: { ega: Ink.lightRed, cga: solid(2) }, // magenta
  yellow: { ega: Ink.yellow, cga: checker(3, 1) }, // white and cyan
  white: { ega: Ink.white, cga: solid(3) },
} as const satisfies Record<string, SpriteColour>;

/** The colours by palette index, in the order of the BMP palette. */
const SPRITE_COLOUR_LIST: readonly SpriteColour[] = Object.values(SPRITE_COLOURS);

/** The EGA ink of each sprite palette index. */
export const EGA_SPRITE_INKS: readonly number[] = SPRITE_COLOUR_LIST.map(({ ega }) => ega);

/** The CGA dither of each sprite palette index. */
export const CGA_SPRITE_DITHER: readonly Dither[] = SPRITE_COLOUR_LIST.map(({ cga }) => cga);
