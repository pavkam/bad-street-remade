import type { SceneColor } from '../rendering/palette.js';
import type { TextPlace } from '../rendering/text-writer.js';
import type { ScreenLine, ScreenTextContext } from './screen-text.js';

/** A run of glyphs a screen shows: where it starts, which glyphs, and the colour they are drawn in. */
export interface ShownText {
  readonly place: TextPlace;
  readonly tiles: readonly number[];
  readonly colour: SceneColor;
}

/** The lines as the screen shows them now: live glyphs read, the place and colour stated. */
export function shownText(
  context: ScreenTextContext,
  lines: readonly ScreenLine[],
  colour: SceneColor,
): ShownText[] {
  return lines.map(({ column, row, glyphs }) => ({
    place: { column, row },
    tiles: glyphs.map((glyph) => (typeof glyph === 'number' ? glyph : glyph(context))),
    colour,
  }));
}
