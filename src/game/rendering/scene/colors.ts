/**
 * Named slots in the game's palette, rather than BIOS color numbers.
 * Names follow ORIGINAL_EGA_PALETTE; the CGA renderer maps the same slots to patterns.
 */
export const SceneColor = {
  Magenta: 4,
  Green: 5,
  DarkGray: 11,
  LightGray: 12,
  BrightCyan: 15,
} as const;
export type SceneColor = (typeof SceneColor)[keyof typeof SceneColor];
