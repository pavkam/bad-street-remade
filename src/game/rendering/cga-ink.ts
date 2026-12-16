/**
 * The four colours a CGA picture holds, by the colour the palette the game ships (the cyan one)
 * shows for each; the other palette shows green, red and brown in the same places.
 */
export const CgaInk = { black: 0, cyan: 1, magenta: 2, white: 3 } as const;

/** The entries of the sixteen-colour table (`CGA_RGB`) that CGA colours are drawn with. */
export const ColourEntry = {
  black: 0,
  green: 2,
  cyan: 3,
  red: 4,
  magenta: 5,
  brown: 6,
  white: 7,
} as const;

/**
 * The entries the three non-background CGA colours show in each palette selection; the intense bit
 * moves all three up by eight.
 */
export const CGA_PALETTE_ENTRIES = {
  one: [ColourEntry.cyan, ColourEntry.magenta, ColourEntry.white],
  zero: [ColourEntry.green, ColourEntry.red, ColourEntry.brown],
} as const;
