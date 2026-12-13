export const CgaMode = { FourColor: 4, Monochrome: 6 } as const;
export type CgaMode = (typeof CgaMode)[keyof typeof CgaMode];
export const CgaLayout = {
  ColorWidth: 320,
  MonochromeWidth: 640,
  Height: 200,
  BytesPerLine: 80,
  OddBankOffset: 0x2000,
  VisibleBytes: 0x4000,
  WorkspaceBytes: 0x10000,
  RgbaChannels: 4,
} as const;
export const CGA_RGB = [
  0x000000, 0x0000aa, 0x00aa00, 0x00aaaa, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555,
  0x5555ff, 0x55ff55, 0x55ffff, 0xff5555, 0xff55ff, 0xffff55, 0xffffff,
] as const;
export const VideoMode = { Cga: 4, Monochrome: 6, Ega: 0x0d } as const;
export const EgaLayout = {
  Width: 320,
  Height: 200,
  PixelsPerByte: 8,
  BytesPerLine: 40,
  VisibleBytes: 8000,
  ScrollRestart: 0x500,
  ScrollCopyBytes: 39,
} as const;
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
