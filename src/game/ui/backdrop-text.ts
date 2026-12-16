import type { SceneColor } from '../rendering/palette.js';
import type { ScreenLine } from './screen-text.js';

/** A line a screen shows, in the colour it is drawn in. */
interface ShownText extends ScreenLine {
  readonly colour: SceneColor;
}

/**
 * The text a screen shows over its background, as a record the scene paints every frame it is
 * shown (`composePicture`): `show` adds lines, `clear` ends the screen.
 */
export class BackdropText {
  private shown: ShownText[] = [];

  /** What the screen shows now, in the order it was shown. */
  get texts(): readonly ShownText[] {
    return this.shown;
  }

  /** Show `lines` in `colour`, except a line that has its own. */
  show(lines: readonly ScreenLine[], colour: SceneColor): void {
    for (const line of lines) {
      this.shown.push({ ...line, colour: line.colour ?? colour });
    }
  }

  clear(): void {
    this.shown = [];
  }
}
