import { fontTiles } from '../ui/font.js';

import type { IndexedBitmap } from '../../resources.js';

/** The colours of a run of text: its glyphs' set pixels, and what fills the cell around them. */
export interface TextInk {
  readonly foreground: number;
  readonly background: number;
}

/** Where a run of text starts, counted in glyph cells from the picture's upper left. */
export interface TextPlace {
  readonly column: number;
  readonly row: number;
}

/**
 * Paint `text` (the font draws each character) side by side into `picture`, from `place`: each glyph's set pixels
 * in the ink's foreground, the rest of its cell in the background, so a blank glyph erases what
 * was there. A cell is as large as its glyph's picture, so text follows the picture's resolution.
 */
export function writeText(
  picture: IndexedBitmap,
  glyphs: readonly IndexedBitmap[],
  text: string,
  place: TextPlace,
  ink: TextInk,
): void {
  for (const [index, tile] of fontTiles(text).entries()) {
    const glyph = glyphs[tile];

    if (glyph === undefined) {
      throw new RangeError(`The font has no glyph ${String(tile)}`);
    }

    const left = (place.column + index) * glyph.width;
    const top = place.row * glyph.height;

    if (left + glyph.width > picture.width || top + glyph.height > picture.height) {
      throw new RangeError('The text does not fit the picture');
    }

    for (let y = 0; y < glyph.height; y++) {
      for (let x = 0; x < glyph.width; x++) {
        const set = glyph.pixels[y * glyph.width + x] !== 0;

        picture.pixels[(top + y) * picture.width + left + x] = set
          ? ink.foreground
          : ink.background;
      }
    }
  }
}
