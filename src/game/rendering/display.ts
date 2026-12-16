import { CGA_INK_COLOURS } from './cga-ink.js';
import { requiredAt } from '../encoding.js';
import {
  CGA_COLOURS,
  type Colour,
  EGA_COLOURS,
  Picture,
  type Presentation,
} from './video-format.js';

export interface DisplayFrame {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}
const OPAQUE_ALPHA = 255;
/** The palette entries that hold black and white in both profiles. */
const BLACK_ENTRY = 0;
const WHITE_ENTRY = 15;

/** A colour as red, green, blue and an opaque alpha. */
function rgbaOf({ red, green, blue }: Colour): number[] {
  return [red, green, blue, OPAQUE_ALPHA];
}

const RGBA_COLORS = CGA_COLOURS.map(rgbaOf);

const EGA_COLORS = EGA_COLOURS.map(rgbaOf);

/** Map every palette index of a picture to its colour. */
function paintPicture(
  indices: Uint8Array,
  colors: readonly (readonly number[])[],
  width: number,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  const height = Picture.Height;
  const length = width * height * Picture.RgbaChannels;
  const pixels = reuse?.length === length ? reuse : new Uint8ClampedArray(length);
  // One 32-bit write per pixel. The table holds each colour's four bytes as they lie in memory, so
  // the bytes written are the same whatever the machine's byte order.
  const table = new Uint32Array(colors.length);

  for (const [entry, color] of colors.entries()) {
    new Uint8Array(table.buffer).set(color, entry * Picture.RgbaChannels);
  }

  const words = new Uint32Array(pixels.buffer, pixels.byteOffset, width * height);

  for (let index = 0; index < words.length; index++) {
    words[index] = requiredAt(table, requiredAt(indices, index));
  }

  return { width, height, pixels };
}

/** Show the publisher splash: twice as wide, each pixel black or white. */
export function decodeMonochromeFrame(
  indices: Uint8Array,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  return paintPicture(
    indices,
    [requiredAt(RGBA_COLORS, BLACK_ENTRY), requiredAt(RGBA_COLORS, WHITE_ENTRY)],
    Picture.MonochromeWidth,
    reuse,
  );
}

/** Show a CGA picture: pixels are the ink numbers 0 to 3, shown as the colours of `CGA_INK_COLOURS`. */
export function decodeCgaFrame(
  indices: Uint8Array,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  const colors = CGA_INK_COLOURS.map((entry) => requiredAt(RGBA_COLORS, entry));

  return paintPicture(indices, colors, Picture.Width, reuse);
}

/** Show an EGA picture: pixels are indices into the 16-colour palette. */
export function decodeEgaFrame(
  indices: Uint8Array,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  return paintPicture(indices, EGA_COLORS, Picture.Width, reuse);
}

export function decodeVideoFrame(
  indices: Uint8Array,
  presentation: Presentation,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  switch (presentation) {
    case 'ega':
      return decodeEgaFrame(indices, reuse);
    case 'splash':
      return decodeMonochromeFrame(indices, reuse);
    case 'cga':
      return decodeCgaFrame(indices, reuse);
  }
}
