import { requiredAt } from '../encoding.js';
import { Ink, PALETTE } from './palette.js';
import { Screen } from './screen.js';

/** What a frame shows: the game picture, or the monochrome publisher splash. */
export type Presentation = 'picture' | 'splash';

/** The publisher splash is a monochrome picture twice as wide. */
const SPLASH_WIDTH = Screen.width * 2;
const RGBA_CHANNELS = 4;

interface DisplayFrame {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

const OPAQUE_ALPHA = 255;
const BYTE_BITS = 8;
const BYTE_MASK = 255;

/** A packed 0xRRGGBB colour as red, green, blue and an opaque alpha. */
function rgbaOf(packed: number): number[] {
  return [
    (packed >>> (2 * BYTE_BITS)) & BYTE_MASK,
    (packed >>> BYTE_BITS) & BYTE_MASK,
    packed & BYTE_MASK,
    OPAQUE_ALPHA,
  ];
}

const COLORS = PALETTE.map(rgbaOf);

/** Map every palette index of a picture to its colour. */
function paintPicture(
  indices: Uint8Array,
  colors: readonly (readonly number[])[],
  width: number,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  const height = Screen.height;
  const length = width * height * RGBA_CHANNELS;
  const pixels = reuse?.length === length ? reuse : new Uint8ClampedArray(length);
  // One 32-bit write per pixel. The table holds each colour's four bytes as they lie in memory, so
  // the bytes written are the same whatever the machine's byte order.
  const table = new Uint32Array(colors.length);

  for (const [entry, color] of colors.entries()) {
    new Uint8Array(table.buffer).set(color, entry * RGBA_CHANNELS);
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
    [requiredAt(COLORS, Ink.black), requiredAt(COLORS, Ink.white)],
    SPLASH_WIDTH,
    reuse,
  );
}

/** Show the game picture: pixels are indices into the palette. */
export function decodePictureFrame(
  indices: Uint8Array,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  return paintPicture(indices, COLORS, Screen.width, reuse);
}

export function decodeVideoFrame(
  indices: Uint8Array,
  presentation: Presentation,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  switch (presentation) {
    case 'picture':
      return decodePictureFrame(indices, reuse);
    case 'splash':
      return decodeMonochromeFrame(indices, reuse);
  }
}
