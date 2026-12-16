import { Screen } from './screen.js';

/** What a frame shows: the game picture, or the monochrome publisher splash. */
export type Presentation = 'picture' | 'splash';

/** The game draws into a 320 × 200 picture with one palette index per pixel. */
export const Picture = {
  Width: Screen.width,
  Height: Screen.height,
  Pixels: Screen.pixels,
  /** The publisher splash is a monochrome picture twice as wide. */
  MonochromeWidth: Screen.width * 2,
  RgbaChannels: 4,
} as const;
/**
 * A tile colour with this bit set (colours 8 to 15) is drawn in two colours from its glyph's bit
 * mask; the original derived the rule from bit 16 of its renderer flags byte, which the session
 * sets once and nothing clears (the scene's phase offsets are at most 3).
 */
export const SPECIAL_TILE_COLOR_BIT = 8;

export const TileGrid = {
  Columns: Screen.tileColumns,
  Rows: Screen.tileRows,
  LastColumn: Screen.tileColumns - 1,
  CellCount: Screen.tileColumns * Screen.tileRows,
  SceneTileWidth: Screen.tileSize / Screen.pixelsPerColumn,
  PixelTileWidth: Screen.tileSize,
  TileHeight: Screen.tileSize,
  /** Entries of a tile's palette: background, two foregrounds, and the colour of a set glyph bit. */
  PaletteEntries: 4,
} as const;
