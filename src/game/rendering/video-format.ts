import { Screen } from './screen.js';

/** The two display profiles the game draws for. Each has its own palette and art. */
export type DisplayProfile = 'cga' | 'ega';

/** What a frame shows: a game picture of one profile, or the monochrome publisher splash. */
export type Presentation = DisplayProfile | 'splash';

/** Both profiles draw into a 320 × 200 picture with one palette index per pixel. */
export const Picture = {
  Width: Screen.width,
  Height: Screen.height,
  Pixels: Screen.pixels,
  /** The publisher splash is a monochrome picture twice as wide. */
  MonochromeWidth: Screen.width * 2,
  RgbaChannels: 4,
} as const;
/** The red, green and blue levels of one display colour. */
export interface Colour {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
}

/** The four levels a channel of an RGBI colour takes: off, intensity alone, on, and on with intensity. */
const OFF = 0;
const DIM = 0x55;
const ON = 0xaa;
const BRIGHT = 0xff;
/** Values a byte takes: a packed colour holds red, green and blue as three of them. */
const BYTE_VALUES = 256;

function colour(red: number, green: number, blue: number): Colour {
  return { red, green, blue };
}

/** The sixteen RGBI colours, by name. */
const COLOURS = {
  black: colour(OFF, OFF, OFF),
  blue: colour(OFF, OFF, ON),
  green: colour(OFF, ON, OFF),
  cyan: colour(OFF, ON, ON),
  red: colour(ON, OFF, OFF),
  magenta: colour(ON, OFF, ON),
  brown: colour(ON, DIM, OFF), // the monitor shows dark yellow as brown
  lightGrey: colour(ON, ON, ON),
  darkGrey: colour(DIM, DIM, DIM),
  lightBlue: colour(DIM, DIM, BRIGHT),
  lightGreen: colour(DIM, BRIGHT, DIM),
  lightCyan: colour(DIM, BRIGHT, BRIGHT),
  lightRed: colour(BRIGHT, DIM, DIM),
  lightMagenta: colour(BRIGHT, DIM, BRIGHT),
  yellow: colour(BRIGHT, BRIGHT, DIM),
  white: colour(BRIGHT, BRIGHT, BRIGHT),
} as const;

/** The CGA profile's colours by index (the index bits are blue, green, red, intensity). */
export const CGA_COLOURS: readonly Colour[] = [
  COLOURS.black,
  COLOURS.blue,
  COLOURS.green,
  COLOURS.cyan,
  COLOURS.red,
  COLOURS.magenta,
  COLOURS.brown,
  COLOURS.lightGrey,
  COLOURS.darkGrey,
  COLOURS.lightBlue,
  COLOURS.lightGreen,
  COLOURS.lightCyan,
  COLOURS.lightRed,
  COLOURS.lightMagenta,
  COLOURS.yellow,
  COLOURS.white,
];

/**
 * The 16 colours of the EGA profile, by palette index. They are the RGBI colours the game's own
 * palette selects: the original's register values reduced to their red, green, blue and intensity
 * bits (tests/ega-registers.mjs holds that table and proves this one against it). Palette indices
 * 8 and 10 are the same red.
 */
export const EGA_COLOURS: readonly Colour[] = [
  COLOURS.black,
  COLOURS.white,
  COLOURS.red,
  COLOURS.cyan,
  COLOURS.magenta,
  COLOURS.green,
  COLOURS.blue,
  COLOURS.yellow,
  COLOURS.lightRed,
  COLOURS.brown,
  COLOURS.lightRed,
  COLOURS.darkGrey,
  COLOURS.lightGrey,
  COLOURS.lightGreen,
  COLOURS.lightBlue,
  COLOURS.lightCyan,
];

/** A colour as one packed 0xRRGGBB number: the form the BMP palettes and the tests compare. */
function packed({ red, green, blue }: Colour): number {
  return (red * BYTE_VALUES + green) * BYTE_VALUES + blue;
}

export const CGA_RGB: readonly number[] = CGA_COLOURS.map(packed);
export const EGA_RGB: readonly number[] = EGA_COLOURS.map(packed);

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
