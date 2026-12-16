/** The game's palette by name (the colours of `GAME_RGB`). */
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

/** A colour the scene draws with: one of the game's inks. */
export type SceneColor = (typeof Ink)[keyof typeof Ink];

/**
 * The ink of every colour of a sprite BMP palette, named for what the sprite sheets show (the RGB
 * each takes in the BMP is the colour of its ink), in palette order: the first key is palette
 * index 0. Two pairs of entries look alike: `blackAlt` repeats black, and `lightRed` and
 * `lightRedAlt` are the same red with their own inks.
 */
const SPRITE_COLOURS = {
  black: Ink.black,
  blue: Ink.blue,
  green: Ink.green,
  blackAlt: Ink.black,
  red: Ink.red,
  magenta: Ink.magenta,
  brown: Ink.brown,
  lightGrey: Ink.lightGrey,
  darkGrey: Ink.darkGrey,
  lightBlue: Ink.lightBlue,
  lightGreen: Ink.lightGreen,
  lightCyan: Ink.lightCyan,
  lightRedAlt: Ink.lightRedAlt,
  lightRed: Ink.lightRed,
  yellow: Ink.yellow,
  white: Ink.white,
} as const;

/** The ink of each sprite palette index. */
export const EGA_SPRITE_INKS: readonly number[] = Object.values(SPRITE_COLOURS);
