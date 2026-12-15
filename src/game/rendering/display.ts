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
const RGBA_COLORS = CGA_RGB.map((rgb) => [rgb >>> 16, (rgb >>> 8) & 255, rgb & 255, OPAQUE_ALPHA]);
const EGA_COLORS = EGA_RGB.map((rgb) => [rgb >>> 16, (rgb >>> 8) & 255, rgb & 255, OPAQUE_ALPHA]);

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
    [requiredAt(RGBA_COLORS, 0), requiredAt(RGBA_COLORS, 15)],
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
  const bright = palette & CGA_PALETTE_BRIGHT ? 8 : 0;
  const colors = (
    palette & CGA_PALETTE_SELECTION
      ? [background, 3 + bright, 5 + bright, 7 + bright]
      : [background, 2 + bright, 4 + bright, 6 + bright]
  ).map((index) => requiredAt(RGBA_COLORS, index));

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
