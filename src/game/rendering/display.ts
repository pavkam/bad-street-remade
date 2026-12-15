import { requiredAt } from '../encoding.js';
import { CGA_RGB, EGA_RGB, Picture, type Presentation } from './video-format.js';

export interface DisplayFrame {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}
const OPAQUE_ALPHA = 255;
const CGA_PALETTE_BRIGHT = 16;
const CGA_PALETTE_SELECTION = 1;
/** The palette entries that hold black and white in both profiles. */
const BLACK_ENTRY = 0;
const WHITE_ENTRY = 15;
/** The bit that selects the intense half of the sixteen-colour palette. */
const INTENSE_OFFSET = 8;
const BITS_PER_CHANNEL = 8;
const CHANNEL_MASK = 0xff;

/** A packed 0xRRGGBB colour as red, green, blue and an opaque alpha. */
function rgbaOf(rgb: number): number[] {
  return [
    rgb >>> (2 * BITS_PER_CHANNEL),
    (rgb >>> BITS_PER_CHANNEL) & CHANNEL_MASK,
    rgb & CHANNEL_MASK,
    OPAQUE_ALPHA,
  ];
}

const RGBA_COLORS = CGA_RGB.map(rgbaOf);
const EGA_COLORS = EGA_RGB.map(rgbaOf);

/**
 * The entries of the sixteen-colour table that the three non-background CGA colours show in each
 * palette selection; the intense bit moves all three up by eight.
 */
const CGA_PALETTE_ONE_ENTRIES = [3, 5, 7] as const;
const CGA_PALETTE_ZERO_ENTRIES = [2, 4, 6] as const;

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

  for (let index = 0; index < width * height; index++) {
    const color = requiredAt(colors, requiredAt(indices, index));

    pixels.set(color, index * Picture.RgbaChannels);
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

/**
 * Show a CGA picture: pixels are palette indices 0 to 3, the background colour then the three
 * colours of the selected palette.
 */
export function decodeCgaFrame(
  indices: Uint8Array,
  palette = CGA_PALETTE_SELECTION,
  background = 0,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  const bright = palette & CGA_PALETTE_BRIGHT ? INTENSE_OFFSET : 0;
  const colors = [
    background,
    ...(palette & CGA_PALETTE_SELECTION ? CGA_PALETTE_ONE_ENTRIES : CGA_PALETTE_ZERO_ENTRIES).map(
      (entry) => entry + bright,
    ),
  ].map((index) => requiredAt(RGBA_COLORS, index));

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
      return decodeCgaFrame(indices, CGA_PALETTE_SELECTION, 0, reuse);
  }
}
