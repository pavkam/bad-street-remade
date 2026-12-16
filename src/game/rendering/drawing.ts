/*
 * What can be drawn into a picture: one colour, a sprite, text, and another picture as it is.
 */
import type { IndexedBitmap } from '../../resources.js';
import { fontTiles, GLYPH_SIZE } from '../ui/font.js';
import { TEXT_GRID, type TextPlace } from '../ui/hud-layout.js';
import { UNITS_PER_COLUMN } from '../playfield/coordinates.js';
import palette from './compiled-palette.js';

/** The size of the game's picture. The page shows it larger (see `fitViewport` in canvas-presenter.ts). */
export const PICTURE_SIZE = {
  width: TEXT_GRID.columns * GLYPH_SIZE,
  height: TEXT_GRID.rows * GLYPH_SIZE,
} as const;

/** A pixel of a sprite is this many pixels of the picture wide. */
const SPRITE_PIXEL_WIDTH = 2;

/** The picture's pixels across the given world units: the one factor from the world to the picture. */
export function unitsToPicture(units: number): number {
  return (units * SPRITE_PIXEL_WIDTH) / UNITS_PER_COLUMN;
}

/** A picture of one colour (index 0) to draw into. */
export function createPicture(width: number, height: number): IndexedBitmap {
  return { width, height, pixels: new Uint8Array(width * height) };
}

/** Where a line of the picture starts among its pixels. */
export function lineStart(picture: IndexedBitmap, line: number): number {
  return line * picture.width;
}

/** Fill the picture's lines from `top` up to `bottom` with one colour. */
export function fillLines(
  picture: IndexedBitmap,
  top: number,
  bottom: number,
  colour: number,
): void {
  picture.pixels.fill(colour, lineStart(picture, top), lineStart(picture, bottom));
}

/** Where a sprite is drawn, in pixels of the picture, and how. */
interface SpritePlace {
  readonly left: number;
  readonly top: number;
  readonly mirrored: boolean;
  /** The picture lines each of its rows covers: characters take two, a prop may take one. */
  readonly linesPerRow: 1 | 2;
}

/** Draw a sprite; its transparent pixels and the parts outside the picture are left out. */
export function drawSprite(
  picture: IndexedBitmap,
  sprite: IndexedBitmap,
  place: SpritePlace,
): void {
  const width = sprite.width * SPRITE_PIXEL_WIDTH;
  const firstLine = Math.max(place.top, 0);
  const endLine = Math.min(place.top + sprite.height * place.linesPerRow, picture.height);

  for (let line = firstLine; line < endLine; line++) {
    const row = Math.floor((line - place.top) / place.linesPerRow) * sprite.width;

    for (let x = 0; x < width; x++) {
      const across = place.left + (place.mirrored ? width - 1 - x : x);
      const colour = sprite.pixels[row + Math.floor(x / SPRITE_PIXEL_WIDTH)];

      if (colour === undefined) {
        throw new RangeError('A sprite holds fewer pixels than its size says');
      }

      if (colour !== palette.transparent && across >= 0 && across < picture.width) {
        picture.pixels[line * picture.width + across] = colour;
      }
    }
  }
}

/** Copy a whole picture into another at `at` (its upper left), every pixel as it is. */
export function copyPicture(
  target: IndexedBitmap,
  source: IndexedBitmap,
  at: { readonly left: number; readonly top: number },
): void {
  if (at.left + source.width > target.width || at.top + source.height > target.height) {
    throw new RangeError('The picture does not fit where it is copied');
  }

  for (let y = 0; y < source.height; y++) {
    target.pixels.set(
      source.pixels.subarray(y * source.width, (y + 1) * source.width),
      (at.top + y) * target.width + at.left,
    );
  }
}

/** The colours of a run of text: its glyphs' set pixels, and what fills the cell around them. */
interface TextInk {
  readonly foreground: number;
  readonly background: number;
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
