/**
 * Characters at the indices used by the panel and replays. The four spaces after
 * the digits reserve the former bar slots. The copyright notice uses two cells.
 */
export const FONT_CHARACTERS = ' 0123456789    ×?_ABCDEFGHIJKLMNOPQRSTUVWXYZ© »';

/** High-score names accept only digits and capital letters. */
export function isTypedNameCharacter(character: string): boolean {
  return /^[0-9A-Z]$/.test(character);
}

/** Convert the text to indices in the same order the build drew the characters. */
export function fontTiles(text: string): number[] {
  const tiles: number[] = [];

  for (const character of text) {
    const tile = FONT_CHARACTERS.indexOf(character);

    if (tile < 0) {
      throw new Error(`The screen font has no glyph for ${JSON.stringify(character)}`);
    }

    tiles.push(tile);

    if (character === '©') {
      tiles.push(tile + 1);
    }
  }

  return tiles;
}
