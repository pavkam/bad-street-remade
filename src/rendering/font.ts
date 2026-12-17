/**
 * The screen font. Text is a run of tile codes, one per 8 × 8 cell, and each code selects a glyph. `assets/graphics/font.png` holds the drawn glyphs (digits, the question mark and the
 * times sign, capitals, the copyright sign and the score label's end) packed one after another, 16
 * cells to a row, in the order of `fontSheetTiles` in `tools/build/shipped-artwork.mjs`. The sheet is not
 * indexed by tile code: the stamina and lives bars and the underscore are drawn by rule (`RULE_GLYPH_ROWS`) and
 * have no cell, and a tile code only meets the sheet through that list.
 *
 * The game's characters are `'0'` to `'Z'`: the tile of a character is its ASCII code minus
 * `ASCII_TILE_OFFSET`, so `'0'` is tile 1 and `'Z'` is tile 43. The seven punctuation marks between
 * `'9'` and `'A'` draw interface pictures instead (stamina-bar pieces and the `?`), so typing `':'`
 * into a high-score name shows a stamina-bar segment: those characters print as bars.
 */
export const GlyphTile = {
  blank: 0,
  digitZero: 1,
  /** Filled body of a stamina bar (ASCII `:`). */
  staminaSegment: 11,
  /** Right-hand end cap of a stamina bar (ASCII `;`). */
  staminaEnd: 12,
  /** One remaining life (ASCII `<`). */
  lifeSegment: 13,
  /** Right-hand end cap of the lives bar (ASCII `=`). */
  livesEnd: 14,
  /** Small cross that ends the stage-complete time bonus line (ASCII `>`). */
  timesSign: 15,
  /** Underscore; the high-score name entry blinks between this and a blank (ASCII `@`). */
  underscore: 17,
  capitalA: 18,
  /** Left half of the copyright sign, which spans two cells. */
  copyrightLeft: 44,
  /** Right half of the copyright sign. */
  copyrightRight: 45,
  /** Closing mark of the player's score label (`1UP  S` plus this cell). */
  scoreLabelEnd: 46,
} as const;

/** The ink and gap columns of the interface bars, as the row masks of an eight-pixel cell (bit 7 is the left pixel). */
const BAR_EDGE = 0b10000000;
const BAR_DOTTED_EDGE = 0b10101010;
const BAR_FILLED = 0b10111111;
/** The underscore is a line one pixel in from the left, on the seventh row. */
const UNDERSCORE_ROW = 6;
const UNDERSCORE_MASK = 0b01111111;

/** A glyph's picture is this many pixels wide and high. */
export const GLYPH_SIZE = 8;
/** The rows of the bars' filled body between their dotted edges: the stamina bar's seven, the lives bar's five. */
const STAMINA_BODY_ROWS = 5;
const LIVES_BODY_ROWS = 3;
/** A bar's dotted top and bottom edge. */
const BAR_EDGE_ROWS = 2;

/** A cell's eight row masks, with `masks` placed from row `first` and the rest blank. */
function rowsFrom(first: number, masks: readonly number[]): readonly number[] {
  return Array.from({ length: GLYPH_SIZE }, (_, row) => masks[row - first] ?? 0);
}

/** `count` copies of one row mask. */
function repeated(mask: number, count: number): number[] {
  return Array.from({ length: count }, () => mask);
}

/**
 * The interface marks drawn by rule rather than from `font.png`: the stamina and lives bars (a
 * dotted top and bottom edge around a filled body, then a one-pixel cap) and the underscore. Each
 * entry holds the eight row masks of its cell; the sheet's cells for these tiles are blank.
 */
export const RULE_GLYPH_ROWS: ReadonlyMap<number, readonly number[]> = new Map([
  [
    GlyphTile.staminaSegment,
    rowsFrom(0, [BAR_DOTTED_EDGE, ...repeated(BAR_FILLED, STAMINA_BODY_ROWS), BAR_DOTTED_EDGE]),
  ],
  [GlyphTile.staminaEnd, rowsFrom(0, repeated(BAR_EDGE, STAMINA_BODY_ROWS + BAR_EDGE_ROWS))],
  [
    GlyphTile.lifeSegment,
    rowsFrom(2, [BAR_DOTTED_EDGE, ...repeated(BAR_FILLED, LIVES_BODY_ROWS), BAR_DOTTED_EDGE]),
  ],
  [GlyphTile.livesEnd, rowsFrom(2, repeated(BAR_EDGE, LIVES_BODY_ROWS + BAR_EDGE_ROWS))],
  [GlyphTile.underscore, rowsFrom(UNDERSCORE_ROW, [UNDERSCORE_MASK])],
]);

/** Number of tile codes the font defines, which is also the first tile code it does not. */
export const FONT_GLYPH_COUNT = GlyphTile.scoreLabelEnd + 1;
/** Tile codes of characters from `'0'` to `'Z'` are their ASCII code minus this offset. */
const ASCII_TILE_OFFSET = 47;

/**
 * Whether a typed character is one the high-score name entry accepts: every code from `'0'` through
 * `'Z'`, so also the seven punctuation codes `:` `;` `<` `=` `>` `?` `@` between `'9'` and `'A'`,
 * which draw the tiles those codes alias (the bar pieces and the `?` glyph, see `characterTile`).
 * As in the original, which tests the code's range only, not for letters or digits alone.
 */
export function isTypedNameCharacter(character: string): boolean {
  return character.length === 1 && character >= '0' && character <= 'Z';
}

/**
 * The tile that draws one character: a space is blank, and `'0'` through `'Z'` follow the
 * character set described above (so `':'` is a stamina segment).
 */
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
 * Characters outside `'0'` to `'Z'` that the font draws: the copyright sign (two cells), the times sign
 * that ends the time bonus line, the underscore of the name entry and the mark that closes a score label.
 */
const SPECIAL_CHARACTERS: Readonly<Record<string, readonly number[]>> = {
  '©': [GlyphTile.copyrightLeft, GlyphTile.copyrightRight],
  '×': [GlyphTile.timesSign],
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

/** The screen holds this many glyph cells: the game's picture is as large as they are. */
export const TEXT_GRID = { columns: 40, rows: 25 } as const;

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
