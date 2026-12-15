/** The two display profiles the game draws for. Each has its own palette and art. */
export type DisplayProfile = 'cga' | 'ega';

/** What a frame shows: a game picture of one profile, or the monochrome publisher splash. */
export type Presentation = DisplayProfile | 'splash';

/** Both profiles draw into a 320 × 200 picture with one palette index per pixel. */
export const Picture = {
  Width: 320,
  Height: 200,
  Pixels: 320 * 200,
  /** The publisher splash is a monochrome picture twice as wide. */
  MonochromeWidth: 640,
  RgbaChannels: 4,
} as const;
export const CGA_RGB = [
  0x000000, 0x0000aa, 0x00aa00, 0x00aaaa, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555,
  0x5555ff, 0x55ff55, 0x55ffff, 0xff5555, 0xff55ff, 0xffff55, 0xffffff,
] as const;
/**
 * The 16 colours of the EGA profile, by palette index. They are the RGBI colours the game's own
 * palette selects: the original's register values reduced to their red, green, blue and
 * intensity bits (tests/ega-registers.mjs holds that table and proves this one against it).
 */
export const EGA_RGB = [
  0x000000, 0xffffff, 0xaa0000, 0x00aaaa, 0xaa00aa, 0x00aa00, 0x0000aa, 0xffff55, 0xff5555,
  0xaa5500, 0xff5555, 0x555555, 0xaaaaaa, 0x55ff55, 0x5555ff, 0x55ffff,
] as const;

/**
 * A tile colour with this bit set (colours 8 to 15) is drawn in two colours from its glyph's bit
 * mask; the original derived the rule from bit 16 of its renderer flags byte, which the session
 * sets once and nothing clears (the scene's phase offsets are at most 3).
 */
export const SPECIAL_TILE_COLOR_BIT = 8;

export const TileGrid = {
  Columns: 40,
  Rows: 25,
  LastColumn: 39,
  CellCount: 1000,
  SceneTileWidth: 4,
  PixelTileWidth: 8,
  TileHeight: 8,
  /** Entries of a tile's palette: background, two foregrounds, and the colour of a set glyph bit. */
  PaletteEntries: 4,
} as const;
