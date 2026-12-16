/**
 * The four colours a CGA picture holds, by the colour the game shows for each (`CGA_INK_COLOURS`).
 */
export const CgaInk = { black: 0, cyan: 1, magenta: 2, white: 3 } as const;

/** The entries of the sixteen-colour table (`CGA_RGB`) that the game's CGA colours are drawn with. */
export const ColourEntry = {
  black: 0,
  cyan: 3,
  magenta: 5,
  white: 7,
} as const;

/** The colour each CGA ink (`CgaInk`, in order) shows, as an entry of the sixteen-colour table. */
export const CGA_INK_COLOURS = [
  ColourEntry.black,
  ColourEntry.cyan,
  ColourEntry.magenta,
  ColourEntry.white,
] as const;
