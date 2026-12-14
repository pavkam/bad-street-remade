export const CgaMode = { FourColor: 4, Monochrome: 6 } as const;
export type CgaMode = (typeof CgaMode)[keyof typeof CgaMode];
/** Both profiles draw into a 320 × 200 picture with one palette index per pixel. */
export const Picture = {
  Width: 320,
  Height: 200,
  Pixels: 320 * 200,
  /** The publisher splash is a monochrome picture twice as wide. */
  MonochromeWidth: 640,
  /** Entries in a work layer, which holds the screen and the room the street rows slide into. */
  WorkPixels: 0x10000,
  RgbaChannels: 4,
} as const;
export const CGA_RGB = [
  0x000000, 0x0000aa, 0x00aa00, 0x00aaaa, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555,
  0x5555ff, 0x55ff55, 0x55ffff, 0xff5555, 0xff55ff, 0xffff55, 0xffffff,
] as const;
export const VideoMode = { Cga: 4, Monochrome: 6, Ega: 0x0d } as const;
export const ORIGINAL_EGA_PALETTE = [
  0x00, 0x3f, 0x04, 0x03, 0x05, 0x02, 0x01, 0x3e, 0x3c, 0x26, 0x3c, 0x38, 0x07, 0x3a, 0x39, 0x1b,
] as const;

export const TileGrid = {
  Columns: 40,
  Rows: 25,
  LastColumn: 39,
  CellCount: 1000,
  SceneTileWidth: 4,
  PixelTileWidth: 8,
  TileHeight: 8,
} as const;
