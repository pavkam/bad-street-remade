/*
 * What can be drawn into a picture: one colour, a sprite, text, and another picture as it is.
 */
import { requiredAt } from '../utils.js';
import { fontTiles, GLYPH_SIZE, TEXT_GRID, type TextPlace } from './font.js';
import { UNITS_PER_COLUMN } from '../streets/coordinates.js';

/** The pixel where a picture has a hole: nothing is drawn there. */
export const HOLE = 0;

const CHANNEL_MAX = 0xff;
const RED_SHIFT = 16;
const GREEN_SHIFT = 8;
const ALPHA_SHIFT = 24;
const LITTLE_ENDIAN = new Uint8Array(Uint32Array.of(1).buffer)[0] === 1;

/**
 * The pixel of the opaque colour `rgb` (0xRRGGBB): its red, green, blue and alpha bytes lie in
 * memory in that order, as a canvas holds them, so a picture is shown without converting it.
 */
export function colourOf(rgb: number): number {
  const red = (rgb >>> RED_SHIFT) & CHANNEL_MAX;
  const green = (rgb >>> GREEN_SHIFT) & CHANNEL_MAX;
  const blue = rgb & CHANNEL_MAX;

  return (
    (LITTLE_ENDIAN
      ? (CHANNEL_MAX << ALPHA_SHIFT) | (blue << RED_SHIFT) | (green << GREEN_SHIFT) | red
      : (red << ALPHA_SHIFT) | (green << RED_SHIFT) | (blue << GREEN_SHIFT) | CHANNEL_MAX) >>> 0
  );
}

/** A picture: one colour per pixel, row by row (see `colourOf` in rendering/drawing.ts); `HOLE` where it draws nothing. */
export interface Bitmap {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint32Array;
}

/** Where one picture's pixels are in the blob of a built module, its size and its colours. */
export interface PictureEntry {
  readonly width: number;
  readonly height: number;
  /** The first pixel's place in `data`. */
  readonly offset: number;
  /** The colour (0xRRGGBB) of each number its pixels hold. */
  readonly colours: readonly number[];
  /** The number that is a hole, if it has holes. */
  readonly transparent?: number;
}

/** What the build emits for a set of pictures (tools/build/picture-pack.mjs): one blob and where to find things in it. */
export interface BuiltPictures {
  readonly data: Uint8Array;
}

/** What `badstr:pictures:<name>` is: a family's pictures by image name, over one blob. */
export interface BuiltFamilyPictures extends BuiltPictures {
  readonly pictures: Readonly<Record<string, PictureEntry>>;
}

/** A picture of a built module: its numbers in the module's blob, turned into its colours. */
export function pictureOf(module: BuiltPictures, entry: PictureEntry): Bitmap {
  return bitmapOf(
    entry.width,
    entry.height,
    module.data.subarray(entry.offset, entry.offset + entry.width * entry.height),
    entry.colours,
    entry.transparent,
  );
}

/**
 * A picture from a file's numbers: each pixel the colour its number names in `colours` (0xRRGGBB),
 * the `transparent` number a hole.
 */
export function bitmapOf(
  width: number,
  height: number,
  numbers: Uint8Array,
  colours: readonly number[],
  transparent?: number,
): Bitmap {
  const table = colours.map(colourOf);
  const pixels = new Uint32Array(numbers.length);

  for (const [at, number] of numbers.entries()) {
    pixels[at] = number === transparent ? HOLE : requiredAt(table, number);
  }

  return { width, height, pixels };
}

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

/** The colour a new picture starts as. */
const BLACK = 0x000000;

/** A black picture to draw into. */
export function createPicture(width: number, height: number): Bitmap {
  return { width, height, pixels: new Uint32Array(width * height).fill(colourOf(BLACK)) };
}

/** Where a line of the picture starts among its pixels. */
export function lineStart(picture: Bitmap, line: number): number {
  return line * picture.width;
}

/** Fill the picture's lines from `top` up to `bottom` with one colour (0xRRGGBB). */
export function fillLines(picture: Bitmap, top: number, bottom: number, colour: number): void {
  picture.pixels.fill(colourOf(colour), lineStart(picture, top), lineStart(picture, bottom));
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
export function drawSprite(picture: Bitmap, sprite: Bitmap, place: SpritePlace): void {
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

      if (colour !== HOLE && across >= 0 && across < picture.width) {
        picture.pixels[line * picture.width + across] = colour;
      }
    }
  }
}

/** Copy a whole picture into another at `at` (its upper left), every pixel as it is. */
export function copyPicture(
  target: Bitmap,
  source: Bitmap,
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

/** The colours (0xRRGGBB) of a run of text: its glyphs' set pixels, and what fills the cell around them. */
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
  picture: Bitmap,
  glyphs: readonly Bitmap[],
  text: string,
  place: TextPlace,
  ink: TextInk,
): void {
  const foreground = colourOf(ink.foreground);
  const background = colourOf(ink.background);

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
        const set = glyph.pixels[y * glyph.width + x] !== HOLE;

        picture.pixels[(top + y) * picture.width + left + x] = set ? foreground : background;
      }
    }
  }
}
