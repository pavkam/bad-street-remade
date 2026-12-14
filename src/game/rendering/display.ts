import { requiredAt } from '../encoding.js';
import { CGA_RGB, ORIGINAL_EGA_PALETTE, Picture, VideoMode } from './video-format.js';

export interface DisplayFrame {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}
const OPAQUE_ALPHA = 255;
const CGA_PALETTE_BRIGHT = 16;
const CGA_PALETTE_SELECTION = 1;
const RGBA_COLORS = CGA_RGB.map((rgb) => [rgb >>> 16, (rgb >>> 8) & 255, rgb & 255, OPAQUE_ALPHA]);
// The EGA palette stores six color bits; this game uses their RGBI subset.
const EGA_COLORS = ORIGINAL_EGA_PALETTE.map((entry) =>
  requiredAt(RGBA_COLORS, (entry & 7) | ((entry >>> 1) & 8)),
);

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
    pixels.set(requiredAt(colors, requiredAt(indices, index)), index * Picture.RgbaChannels);
  }

  return { width, height, pixels };
}

/**
 * Show a CGA picture: pixels are palette indices 0 to 3, the background colour then the three
 * colours of the selected palette. Monochrome pictures are twice as wide and black or white.
 */
export function decodeCgaFrame(
  indices: Uint8Array,
  mode: number,
  palette = CGA_PALETTE_SELECTION,
  background = 0,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  if (mode === VideoMode.Monochrome) {
    return paintPicture(
      indices,
      [requiredAt(RGBA_COLORS, 0), requiredAt(RGBA_COLORS, 15)],
      Picture.MonochromeWidth,
      reuse,
    );
  }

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
  mode: number,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  return mode === VideoMode.Ega
    ? decodeEgaFrame(indices, reuse)
    : decodeCgaFrame(indices, mode, CGA_PALETTE_SELECTION, 0, reuse);
}
