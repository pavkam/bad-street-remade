import type { Font, Picture } from './index.js';

const HEIGHT = 8;
const SLANTED_ROWS = 3;
const RGBA_CHANNELS = 4;
const ALPHA = 3;
const HALF_OPAQUE = 128;
const MAX_LINES = 128;

/** Rasterize whole lines with Canvas. Keep recently used labels and scores between frames. */
export function canvasFont(context: CanvasRenderingContext2D): Font {
  const lines = new Map<string, Picture>();

  return (text) => {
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
    const pixels = new Uint32Array(width * HEIGHT);

    // Press Start 2P has no italic face. Lean the top three rows one pixel
    // right so the slant stays sharp at the game's native resolution.
    for (let at = 0; at < pixels.length; at++) {
      const shift = at < SLANTED_ROWS * width ? 1 : 0;

      if ((data[at * RGBA_CHANNELS + ALPHA] ?? 0) >= HALF_OPAQUE && (at % width) + shift < width) {
        pixels[at + shift] = 0xffffffff;
      }
    }

    const line = { width, height: HEIGHT, pixels };

    if (lines.size >= MAX_LINES) {
      lines.clear();
    }

    lines.set(text, line);

    return line;
  };
}
