import type { SceneColor } from '../rendering/palette.js';
import type { TextPlace } from '../rendering/text-writer.js';
import type { ScreenLabels } from './screen-labels.js';
import type { ScreenLine } from './screen-text.js';

/** A run of glyphs a screen shows: where it starts, which glyphs, and the colour they are drawn in. */
export interface ShownText {
  readonly place: TextPlace;
  readonly tiles: readonly number[];
  readonly colour: SceneColor;
}

/**
 * The text a screen shows over its background, as a record the scene paints every frame it is
 * shown (`composePicture`): `show` adds lines, `clear` ends the screen. Live values are read when
 * a line is shown.
 */
export class BackdropText {
  private shown: ShownText[] = [];

  constructor(private readonly labels: ScreenLabels) {}

  /** What the screen shows now, in the order it was shown. */
  get texts(): readonly ShownText[] {
    return this.shown;
  }

  /** Show `lines` in `colour`, except a line that has its own. */
  show(lines: readonly ScreenLine[], colour: SceneColor): void {
    for (const line of lines) {
      this.shown.push({
        place: { column: line.column, row: line.row },
        tiles: line.glyphs.map((glyph) =>
          typeof glyph === 'number' ? glyph : glyph({ labels: this.labels }),
        ),
        colour: line.colour ?? colour,
      });
    }
  }

  clear(): void {
    this.shown = [];
  }
}
