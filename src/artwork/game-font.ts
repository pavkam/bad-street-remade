import type { Font, Picture } from '../rendering/index.js';
import { fontTiles } from './font-tiles.js';

/** The screen font: its pictures, one per tile code. */
export class GameFont implements Font {
  constructor(private readonly glyphs: readonly Picture[]) {}

  glyphsOf(text: string): readonly Picture[] {
    return fontTiles(text).map((tile) => {
      const glyph = this.glyphs[tile];

      if (glyph === undefined) {
        throw new RangeError(`The font has no glyph ${String(tile)}`);
      }

      return glyph;
    });
  }
}
