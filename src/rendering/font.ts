import { type Bitmap, colourOf, HOLE, SCREEN_COLOURS, TEXT_GRID } from './drawing.js';
import type { Layer } from './screen.js';

/**
 * The screen font. Text is a run of tile codes, one per cell, and each code selects a glyph:
 * `assets/graphics/font.png` holds the drawn glyphs packed one after another, 16 cells to a row, in the
 * order of `SHEET_TILES`. The tile of a digit or a capital is its ASCII code minus
 * `ASCII_TILE_OFFSET`, so `'0'` is tile 1 and `'Z'` is tile 43; the few other characters it draws are
 * listed in `SPECIAL_CHARACTERS`.
 */
export const GlyphTile = {
  blank: 0,
  digitZero: 1,
  /** Small cross that ends the stage-complete time bonus line. */
  timesSign: 15,
  /** The question mark, which a high-score name left empty shows. */
  questionMark: 16,
  /** Underscore; the high-score name entry blinks between this and a blank. */
  underscore: 17,
  capitalA: 18,
  /** Left half of the copyright sign, which spans two cells. */
  copyrightLeft: 44,
  /** Right half of the copyright sign. */
  copyrightRight: 45,
  /** Closing mark of the player's score label (`1UP  S` plus this cell). */
  scoreLabelEnd: 46,
} as const;

/** The ten digits, tiles 1 to 10. */
const DIGITS = 10;

/**
 * The tile codes `font.png` draws, in sheet order. Blank has no cell, and codes 11 to 14 (the
 * characters `:` to `=`) draw nothing: the original drew pieces of the status panel's bars there,
 * which the panel now draws from its own pictures.
 */
export const SHEET_TILES: readonly number[] = Array.from(
  { length: GlyphTile.scoreLabelEnd },
  (_, index) => index + 1,
).filter((tile) => tile < GlyphTile.digitZero + DIGITS || tile >= GlyphTile.timesSign);

/** Number of tile codes the font defines, which is also the first tile code it does not. */
export const FONT_GLYPH_COUNT = GlyphTile.scoreLabelEnd + 1;
/** Tile codes of characters from `'0'` to `'Z'` are their ASCII code minus this offset. */
const ASCII_TILE_OFFSET = 47;

/**
 * Whether a typed character is one the high-score name entry accepts: a digit or a capital. (The
 * original took every code from `'0'` to `'Z'`, so typing `:` printed a piece of a stamina bar; that
 * quirk is gone.)
 */
export function isTypedNameCharacter(character: string): boolean {
  return /^[0-9A-Z]$/.test(character);
}

/** The tile that draws one character: a space is blank, then the digits and the capitals. */
function characterTile(character: string): number {
  if (character === ' ') {
    return GlyphTile.blank;
  }

  if (!isTypedNameCharacter(character)) {
    throw new Error(`The screen font has no glyph for ${JSON.stringify(character)}`);
  }

  return character.charCodeAt(0) - ASCII_TILE_OFFSET;
}

/** A whole number as text in `cells` places: right-aligned, blank-padded, keeping only its last `cells` digits. */
export function numberText(value: number, cells: number): string {
  return String(value % 10 ** cells).padStart(cells, ' ');
}

/**
 * Characters besides the digits and capitals that the font draws: the copyright sign (two cells), the
 * times sign that ends the time bonus line, the question mark, the underscore of the name entry and the
 * mark that closes a score label.
 */
const SPECIAL_CHARACTERS: Readonly<Record<string, readonly number[]>> = {
  '©': [GlyphTile.copyrightLeft, GlyphTile.copyrightRight],
  '×': [GlyphTile.timesSign],
  '?': [GlyphTile.questionMark],
  _: [GlyphTile.underscore],
  '»': [GlyphTile.scoreLabelEnd],
};

/** How many glyph cells `text` covers (the copyright sign takes two). */
export function textWidth(text: string): number {
  return fontTiles(text).length;
}

/** Tiles that draw `text`: spaces, digits, capitals and the special characters. */
export function fontTiles(text: string): number[] {
  const tiles: number[] = [];

  for (const character of text) {
    tiles.push(...(SPECIAL_CHARACTERS[character] ?? [characterTile(character)]));
  }

  return tiles;
}

/** Where a run of text starts, counted in glyph cells from the picture's upper left. */
export interface TextPlace {
  readonly column: number;
  readonly row: number;
}

/** The cell `count` cells to the right of `place` (to the left for a negative count). */
export function along(place: TextPlace, count: number): TextPlace {
  return { column: place.column + count, row: place.row };
}

/** One run of text on the screen; `column` and `row` count glyph cells from the upper left. */
export interface ScreenLine {
  readonly column: number;
  readonly row: number;
  readonly text: string;
  /** The colour it is drawn in, where it is not the screen's usual one. */
  readonly colour?: number;
}

/** The only place that spells a position as a column and a row; every screen below states a rule or a named exception. */
export function line(column: number, row: number, text: string, colour?: number): ScreenLine {
  return colour === undefined ? { column, row, text } : { column, row, text, colour };
}

/** The column that centres `cells` glyphs, rounding a half cell to the right. */
export function centred(cells: number): number {
  return Math.ceil((TEXT_GRID.columns - cells) / 2);
}

/** The colours (0xRRGGBB) of a run of text: its glyphs' set pixels, and what fills the cell around them. */
export interface TextInk {
  readonly foreground: number;
  readonly background: number;
}

/** The screen font: its glyph pictures, one per tile code, and the drawing of text with them. */
export class Font {
  constructor(private readonly glyphs: readonly Bitmap[]) {}

  /**
   * Paint `text` side by side into `target` from `place`: each glyph's set pixels in the ink's
   * foreground, the rest of its cell in the background, so a blank glyph erases what was there. A cell
   * is as large as its glyph's picture, so text follows the picture's resolution.
   */
  draw(target: Bitmap, place: TextPlace, text: string, ink: TextInk): void {
    const foreground = colourOf(ink.foreground);
    const background = colourOf(ink.background);

    for (const [index, tile] of fontTiles(text).entries()) {
      const glyph = this.glyphs[tile];

      if (glyph === undefined) {
        throw new RangeError(`The font has no glyph ${String(tile)}`);
      }

      const left = (place.column + index) * glyph.width;
      const top = place.row * glyph.height;

      if (left + glyph.width > target.width || top + glyph.height > target.height) {
        throw new RangeError('The text does not fit the picture');
      }

      for (let y = 0; y < glyph.height; y++) {
        for (let x = 0; x < glyph.width; x++) {
          const set = glyph.pixels[y * glyph.width + x] !== HOLE;

          target.pixels[(top + y) * target.width + left + x] = set ? foreground : background;
        }
      }
    }
  }
}

/** The text a screen shows (the menu, a stage card, the high scores, the stage-complete banner). */
/** Fixed on the screen and still in a shake. */
export class TextLayer implements Layer {
  readonly scrollFactor = 0;
  readonly shakes = false;

  /** The lines in the order they were shown, each in its colour; drawn every frame until `clear`. */
  readonly lines: (ScreenLine & { readonly colour: number })[] = [];

  constructor(private readonly font: Font) {}

  /** Shows `lines` too, in `colour`, except a line that has its own. */
  show(lines: readonly ScreenLine[], colour: number): void {
    for (const line of lines) {
      this.lines.push({ ...line, colour: line.colour ?? colour });
    }
  }

  clear(): void {
    this.lines.length = 0;
  }

  draw(picture: Bitmap): void {
    for (const { column, row, text, colour } of this.lines) {
      this.font.draw(picture, { column, row }, text, {
        foreground: colour,
        background: SCREEN_COLOURS.ground,
      });
    }
  }
}
