import { requiredAt } from '../encoding.js';
import { CGA_RGB, CgaLayout, EgaLayout, ORIGINAL_EGA_PALETTE, VideoMode } from './video-format.js';

export interface DisplayFrame {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}
const CHANNELS_PER_PIXEL = 4;
const OPAQUE_ALPHA = 255;
const CGA_PALETTE_BRIGHT = 16;
const CGA_PALETTE_SELECTION = 1;
const RGBA_COLORS = CGA_RGB.map((rgb) => [rgb >>> 16, (rgb >>> 8) & 255, rgb & 255, OPAQUE_ALPHA]);
// The EGA palette stores six color bits; this game uses their RGBI subset.
const EGA_COLORS = ORIGINAL_EGA_PALETTE.map((entry) =>
  requiredAt(RGBA_COLORS, (entry & 7) | ((entry >>> 1) & 8)),
);

function pixelsFor(
  width: number,
  height: number,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): Uint8ClampedArray<ArrayBuffer> {
  const length = width * height * CHANNELS_PER_PIXEL;

  return reuse?.length === length ? reuse : new Uint8ClampedArray(length);
}

/** Decode packed CGA artwork independently from canvas and game state. */
export function decodeCgaFrame(
  video: Uint8Array,
  mode: number,
  palette = CGA_PALETTE_SELECTION,
  background = 0,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  const monochrome = mode === VideoMode.Monochrome;
  const width = monochrome ? CgaLayout.MonochromeWidth : CgaLayout.ColorWidth;
  const height = CgaLayout.Height;
  const pixels = pixelsFor(width, height, reuse);
  const bright = palette & CGA_PALETTE_BRIGHT ? 8 : 0;
  const colors = (
    palette & CGA_PALETTE_SELECTION
      ? [background, 3 + bright, 5 + bright, 7 + bright]
      : [background, 2 + bright, 4 + bright, 6 + bright]
  ).map((index) => requiredAt(RGBA_COLORS, index));
  const pixelsPerByte = monochrome ? 8 : 4;

  for (let y = 0; y < height; y++) {
    const row =
      Math.floor(y / 2) * CgaLayout.BytesPerLine + (y % 2 === 0 ? 0 : CgaLayout.OddBankOffset);

    for (let x = 0; x < width; x++) {
      const packed = requiredAt(video, row + Math.floor(x / pixelsPerByte));
      // Shifts decode actual image pixels, not simulated integers.
      const pixel = monochrome
        ? (packed >>> (7 - (x % 8))) & 1
        : (packed >>> (6 - (x % 4) * 2)) & 3;
      const color = monochrome
        ? requiredAt(RGBA_COLORS, pixel === 0 ? 0 : 15)
        : requiredAt(colors, pixel);

      pixels.set(color, (y * width + x) * CHANNELS_PER_PIXEL);
    }
  }

  return { width, height, pixels };
}

export function decodeEgaFrame(
  video: Uint8Array,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  const width = EgaLayout.Width;
  const height = EgaLayout.Height;
  const pixels = pixelsFor(width, height, reuse);

  for (let index = 0; index < width * height; index++) {
    pixels.set(requiredAt(EGA_COLORS, requiredAt(video, index)), index * CHANNELS_PER_PIXEL);
  }

  return { width, height, pixels };
}

export function decodeVideoFrame(
  video: Uint8Array,
  mode: number,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  return mode === VideoMode.Ega
    ? decodeEgaFrame(video, reuse)
    : decodeCgaFrame(video, mode, CGA_PALETTE_SELECTION, 0, reuse);
}
