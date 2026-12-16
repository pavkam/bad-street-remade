import palette from './compiled-palette.js';

/**
 * The game's one palette: 256 colours by index, from assets/graphics/palette.json (the build embeds it,
 * and the picture tools read the same file). Every picture holds palette indices and the presenter turns
 * the finished picture into screen colours with this table. The first sixteen are the colours the
 * original's pictures and the recordings number, in the original's order.
 */
export const PALETTE: readonly number[] = palette.colours;

/** The picture index that draws nothing (a sprite's holes); no colour of the game has it. */
export const TRANSPARENT: number = palette.transparent;

/** The first sixteen colours by name, in palette order (the names palette.json gives them). */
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

/** A colour the scene draws with: one of the game's named colours. */
export type SceneColor = (typeof Ink)[keyof typeof Ink];
