/**
 * The screen font. The scene's tile plane stores one byte per 8 × 8 cell, and each byte selects a
 * glyph from `assets/graphics/font.bmp`. That sheet holds every glyph the game can display, in
 * tile-code order, `SHEET_COLUMNS` cells to a row.
 *
 * Tile codes follow the original character set: for the codes the game can type or compute, a
 * tile code is the ASCII code minus `ASCII_TILE_OFFSET`, so `'0'` is tile 1 and `'Z'` is tile 43.
 * The punctuation between `'9'` and `'A'` was replaced by interface pictures, which is why typing
 * `':'` into a high-score name shows a stamina-bar segment. The aliasing is original behaviour.
 */
export const GlyphTile = {
  blank: 0,
  digitZero: 1,
  digitNine: 10,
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
  questionMark: 16,
  /** Underscore; the high-score name entry blinks between this and a blank (ASCII `@`). */
  underscore: 17,
  capitalA: 18,
  capitalZ: 43,
  /** Left half of the copyright sign, which spans two cells. */
  copyrightLeft: 44,
  /** Right half of the copyright sign. */
  copyrightRight: 45,
  /** Closing mark of the player's score label (`1UP  S` plus this cell). */
  scoreLabelEnd: 46,
} as const;

/** Number of glyphs on the sheet, which is also the first tile code the font does not define. */
export const FONT_GLYPH_COUNT = GlyphTile.scoreLabelEnd + 1;
/** Glyph cells per row of `font.bmp`. */
export const FONT_SHEET_COLUMNS = 16;
/** Tile codes of characters from `'0'` to `'Z'` are their ASCII code minus this offset. */
export const ASCII_TILE_OFFSET = 47;

/** The tile that draws decimal digit `digit`; digits past nine continue into the original's aliased punctuation. */
export function digitTile(digit: number): number {
  return GlyphTile.digitZero + digit;
}

/** Whether a typed character is one the high-score name entry accepts: `'0'` through `'Z'`. */
export function isTypedNameCharacter(character: string): boolean {
  return character.length === 1 && character >= '0' && character <= 'Z';
}

/**
 * The tile that draws one character: a space is blank, and `'0'` through `'Z'` follow the ASCII
 * aliasing described above (so `':'` is a stamina segment, as in the original).
 */
export function characterTile(character: string): number {
  if (character === ' ') {
    return GlyphTile.blank;
  }

  if (!isTypedNameCharacter(character)) {
    throw new Error(`The screen font has no glyph for ${JSON.stringify(character)}`);
  }

  return character.charCodeAt(0) - ASCII_TILE_OFFSET;
}

const copyrightSign = [GlyphTile.copyrightLeft, GlyphTile.copyrightRight];

/** Tiles that draw `text`: spaces, digits, capitals and the copyright sign. */
export function fontTiles(text: string): number[] {
  const tiles: number[] = [];

  for (const character of text) {
    if (character === '©') {
      tiles.push(...copyrightSign);
    } else {
      tiles.push(characterTile(character));
    }
  }

  return tiles;
}
