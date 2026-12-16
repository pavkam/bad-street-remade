import { PNG } from 'pngjs';

// Reads the authored pictures (uncompressed indexed BMP files) at build time and in the Node tools.
// A picture that is wrong stops the build with its file name and what is wrong with it: every
// function takes the name to put in front of the reason.

/** "BM" read as a little-endian 16-bit value. */
const BITMAP_MAGIC = 0x4d42;
const RGB_MASK = 0xffffff;
/** Byte offsets of the fields read from a Windows bitmap file and its 40-byte info header. */
const BMP = {
  signature: 0,
  fileSize: 2,
  pixelOffset: 10,
  headerSize: 14,
  width: 18,
  height: 22,
  planes: 26,
  bitsPerPixel: 28,
  compression: 30,
  colorCount: 46,
};
const MAX_PALETTE_COLORS = 256;
const FILE_HEADER_BYTES = 14;
const INFO_HEADER_BYTES = 40;
const PALETTE_ENTRY_BYTES = 4;
const BITS_PER_PIXEL = 8;
/** An indexed bitmap holds one colour plane, uncompressed. */
const COLOR_PLANES = 1;
const NO_COMPRESSION = 0;

/** The colours of a sprite picture's palette. */
export const SPRITE_PALETTE_COLORS = 16;

/** A picture's problem, with the file it is in. */
export class PictureError extends Error {
  constructor(file, reason) {
    super(`${file}: ${reason}`);
    this.name = 'PictureError';
  }
}

/** Read an uncompressed indexed BMP without any colour conversion losing palette indices. */
export function decodeIndexedBitmap(bytes, file) {
  if (bytes.length < FILE_HEADER_BYTES + INFO_HEADER_BYTES) {
    throw new PictureError(file, 'Truncated bitmap header');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const pixelOffset = view.getUint32(BMP.pixelOffset, true);
  const headerSize = view.getUint32(BMP.headerSize, true);
  const width = view.getInt32(BMP.width, true);
  const signedHeight = view.getInt32(BMP.height, true);
  const height = Math.abs(signedHeight);
  const colorCount = view.getUint32(BMP.colorCount, true);
  const stride = Math.ceil(width / PALETTE_ENTRY_BYTES) * PALETTE_ENTRY_BYTES;
  const paletteEnd = FILE_HEADER_BYTES + headerSize + colorCount * PALETTE_ENTRY_BYTES;

  if (
    view.getUint16(BMP.signature, true) !== BITMAP_MAGIC ||
    view.getUint32(BMP.fileSize, true) !== bytes.length ||
    headerSize !== INFO_HEADER_BYTES ||
    view.getUint16(BMP.planes, true) !== COLOR_PLANES ||
    view.getUint16(BMP.bitsPerPixel, true) !== BITS_PER_PIXEL ||
    view.getUint32(BMP.compression, true) !== NO_COMPRESSION ||
    width <= 0 ||
    height === 0 ||
    colorCount === 0 ||
    colorCount > MAX_PALETTE_COLORS ||
    pixelOffset < paletteEnd ||
    pixelOffset > bytes.length ||
    stride * height > bytes.length - pixelOffset
  ) {
    throw new PictureError(file, 'Unsupported or damaged indexed bitmap');
  }

  const palette = Array.from(
    { length: colorCount },
    (_, index) =>
      view.getUint32(FILE_HEADER_BYTES + headerSize + index * PALETTE_ENTRY_BYTES, true) & RGB_MASK,
  );
  const pixels = new Uint8Array(width * height);

  for (let y = 0; y < height; y++) {
    const sourceY = signedHeight < 0 ? y : height - y - 1;
    const row = bytes.subarray(
      pixelOffset + sourceY * stride,
      pixelOffset + sourceY * stride + width,
    );

    if (row.some((index) => index >= colorCount)) {
      throw new PictureError(file, 'Bitmap pixel refers to a missing palette color');
    }

    pixels.set(row, y * width);
  }

  return { width, height, pixels, palette };
}

/** A sprite picture: any size, with the sprite palette of sixteen colours. */
export function decodeSpritePicture(bytes, file) {
  const bitmap = decodeIndexedBitmap(bytes, file);

  if (bitmap.palette.length !== SPRITE_PALETTE_COLORS) {
    throw new PictureError(
      file,
      `A sprite picture has ${String(SPRITE_PALETTE_COLORS)} palette colours, this one has ${String(bitmap.palette.length)}`,
    );
  }

  return bitmap;
}

const BYTE = 256;
const OPAQUE = 255;
const hex = (rgb) => `#${rgb.toString(16).padStart(6, '0')}`;

/**
 * The colours of a sprite picture's palette, in palette order, as 0xRRGGBB: what a shipped sprite's
 * bitmap holds (the game draws index i in the ink `EGA_SPRITE_INKS[i]`). Index 3 is a second black
 * that is drawn, and 12 and 13 are the same red.
 */
export const SPRITE_PALETTE_RGB = [
  0x000000, 0x0000aa, 0x00aa00, 0x000000, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555,
  0x5555ff, 0x55ff55, 0x55ffff, 0xff5555, 0xff5555, 0xffff55, 0xffffff,
];

/**
 * A sprite picture drawn as a PNG in the sixteen colours of the sprite palette
 * (`SPRITE_PALETTE_RGB`): a pixel is the first palette index of its colour, and a transparent pixel
 * (or black, which the first index stands for) is index 0. A pixel of any other colour stops with the
 * file, the pixel, the colour and the sixteen that are allowed.
 */
export function decodeSpritePng(bytes, file) {
  const egaColours = SPRITE_PALETTE_RGB;
  let png;

  try {
    png = PNG.sync.read(Buffer.from(bytes));
  } catch (error) {
    throw new PictureError(file, `Not a readable PNG (${error.message})`);
  }

  const { width, height, data } = png;
  const pixels = new Uint8Array(width * height);

  for (let at = 0; at < pixels.length; at++) {
    const [red, green, blue, alpha] = data.subarray(at * 4, at * 4 + 4);
    const rgb = (red * BYTE + green) * BYTE + blue;
    const index = alpha < OPAQUE ? 0 : egaColours.indexOf(rgb);

    if (index < 0) {
      throw new PictureError(
        file,
        `The pixel at column ${String(at % width)}, row ${String(Math.floor(at / width))} is ${hex(rgb)}, which is not one of the sixteen sprite colours (${egaColours.map(hex).join(' ')}); use exactly those, and transparency for the background`,
      );
    }

    pixels[at] = index;
  }

  return { width, height, pixels, palette: [...egaColours] };
}
