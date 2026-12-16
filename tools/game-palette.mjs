import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PictureError } from './indexed-png.mjs';

/** The palette index that draws nothing, in every picture that has holes (sprites). */
export const TRANSPARENT_INDEX = 255;

/** Colours in a picture file's palette. */
export const PALETTE_COLOURS = 256;

/**
 * The palette every picture file carries, as 0xRRGGBB by index, read from
 * `assets/graphics/palette.json`: the file the game and the tools both read, so that no tool of the
 * build needs the game to be built first.
 */
export async function gamePalette(root) {
  const { colours } = JSON.parse(
    await readFile(join(root, 'assets/graphics/palette.json'), 'utf8'),
  );

  return colours.map(({ rgb }) => Number.parseInt(rgb.slice(1), 16));
}

/**
 * What the build embeds in the game as `compiled-palette.js`: the 256 colours as 0xRRGGBB numbers and
 * the transparent index, from the same file.
 */
export async function compilePalette(root) {
  const { transparent } = JSON.parse(
    await readFile(join(root, 'assets/graphics/palette.json'), 'utf8'),
  );

  return { colours: await gamePalette(root), transparent };
}

/** The colours the game draws with so far: indices 0 to 15 (the rest of the palette is unused). */
const DRAWN_COLOURS = 16;

const hex = (rgb) => `#${rgb.toString(16).padStart(6, '0')}`;

/**
 * Checks that a picture draws with the game's palette: every pixel is one of its colours (or the
 * transparent index), and the file's colour of that index is the game's, so that a picture saved by
 * a tool that renumbers colours is refused with the first pixel that is wrong.
 */
export function checkGameColours({ width, pixels, palette: own, transparent }, file, palette) {
  for (const [at, index] of pixels.entries()) {
    const where = `The pixel at column ${String(at % width)}, row ${String(Math.floor(at / width))}`;

    if (index === TRANSPARENT_INDEX) {
      if (transparent !== TRANSPARENT_INDEX) {
        throw new PictureError(
          file,
          `${where} is index ${String(index)}, which the file does not make transparent`,
        );
      }
    } else if (index >= DRAWN_COLOURS) {
      throw new PictureError(
        file,
        `${where} is index ${String(index)}; the game draws with the indices 0 to ${String(DRAWN_COLOURS - 1)} and ${String(TRANSPARENT_INDEX)} (transparent)`,
      );
    } else if (own[index] !== palette[index]) {
      throw new PictureError(
        file,
        `${where} is index ${String(index)}, whose colour in the file is ${hex(own[index])} but the game's is ${hex(palette[index])}; save the picture with the game's palette`,
      );
    }
  }
}
