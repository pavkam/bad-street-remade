import { type Font, type Image, image } from './index.js';

/** Rasterize whole lines with Canvas. Keep recently used labels and scores between frames. */
export function canvasFont(context: CanvasRenderingContext2D): Font {
  if (
    typeof context.canvas !== 'object' ||
    typeof context.fillText !== 'function' ||
    typeof context.getImageData !== 'function'
  ) {
    throw new TypeError('Font needs a canvas context with fillText and getImageData');
  }

  const lines = new Map<string, Image>();

  return {
    print(text: string): Image {
      if (typeof text !== 'string') {
        throw new TypeError('Font text must be a string');
      }

      if (text.length === 0) {
        throw new RangeError('A font picture needs at least one character');
      }

      const cached = lines.get(text);

      if (cached) {
        return cached;
      }

      const width = text.length * HEIGHT;

      context.canvas.width = width;
      context.canvas.height = HEIGHT;
      context.font = `${String(HEIGHT)}px "Press Start 2P"`;
      context.fillText(text, 0, HEIGHT);

      const { data } = context.getImageData(0, 0, width, HEIGHT);

      if (data.length !== width * HEIGHT * RGBA_CHANNELS) {
        throw new Error('Canvas returned an incomplete RGBA text image');
      }

      const pixels = new Uint32Array(width * HEIGHT);

      // Press Start 2P has no italic face. Lean the top three rows one pixel
      // right so the slant stays sharp at the game's native resolution.
      for (let at = 0; at < pixels.length; at++) {
        const shift = at < SLANTED_ROWS * width ? 1 : 0;

        if (
          (data[at * RGBA_CHANNELS + ALPHA] ?? 0) >= HALF_OPAQUE &&
          (at % width) + shift < width
        ) {
          pixels[at + shift] = 0xffffffff;
        }
      }

      const line = image({ width, height: HEIGHT, pixels });

      if (lines.size >= MAX_LINES) {
        lines.clear();
      }

      lines.set(text, line);

      return line;
    },
  };
}

const HEIGHT = 8;
const SLANTED_ROWS = 3;
const RGBA_CHANNELS = 4;
const ALPHA = 3;
const HALF_OPAQUE = 128;
const MAX_LINES = 128;
