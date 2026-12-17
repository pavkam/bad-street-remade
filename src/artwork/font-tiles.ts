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

/** Tiles that draw `text`: spaces, digits, capitals and the special characters. */
export function fontTiles(text: string): number[] {
  const tiles: number[] = [];

  for (const character of text) {
    tiles.push(...(SPECIAL_CHARACTERS[character] ?? [characterTile(character)]));
  }

  return tiles;
}
