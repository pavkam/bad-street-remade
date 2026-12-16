import { createPicture, lineStart, PICTURE_SIZE, writeText } from './drawing.js';
import { GameParameters } from '../parameters.js';
import { PANEL_HEIGHT } from '../ui/hud-layout.js';
import type { ScreenLine } from '../ui/screen-text.js';
import type { IndexedBitmap } from '../../resources.js';

/** The rows the frame shake displaces. */
const SHAKE_ROWS = 4;

/** One of the things the screen shows. It draws into the picture, over what the layers before it drew. */
export interface Layer {
  draw(picture: IndexedBitmap): void;
}

/** Draws the game's picture: every layer, whole and in order, each frame. */
export class Renderer {
  /** The picture as it was last drawn. */
  readonly picture = createPicture(PICTURE_SIZE.width, PICTURE_SIZE.height);
  /** The rows a shake pushed off the bottom of the picture. */
  private shaken = new Uint8Array(0);

  /** `layers` go from the back to the front. */
  constructor(private readonly layers: readonly Layer[]) {}

  /** Draws one frame. Call it once a frame: a layer may take what happened since the last one. */
  render(): void {
    for (const layer of this.layers) {
      layer.draw(this.picture);
    }
  }

  /**
   * Shake the frame: the rows below the status panel, with all that is drawn there, are shown shifted
   * down until `endShake`. When to shake and for how long belong to the frame loop (controller.ts).
   */
  beginShake(): void {
    const { picture } = this;
    const street = lineStart(picture, PANEL_HEIGHT);
    const bottom = lineStart(picture, picture.height - SHAKE_ROWS);

    this.shaken = picture.pixels.slice(bottom);
    picture.pixels.copyWithin(street + lineStart(picture, SHAKE_ROWS), street, bottom);
  }

  /** Put the rows back where they were before the shake. */
  endShake(): void {
    const { picture } = this;
    const street = lineStart(picture, PANEL_HEIGHT);

    picture.pixels.copyWithin(street, street + lineStart(picture, SHAKE_ROWS));
    picture.pixels.set(this.shaken, lineStart(picture, picture.height - SHAKE_ROWS));
  }
}

/** The text a screen shows (the menu, a stage card, the high scores, the stage-complete banner). */
export class TextLayer implements Layer {
  /** The lines in the order they were shown, each in its colour; drawn every frame until `clear`. */
  readonly lines: (ScreenLine & { readonly colour: number })[] = [];

  constructor(private readonly glyphs: readonly IndexedBitmap[]) {}

  /** Shows `lines` too, in `colour`, except a line that has its own. */
  show(lines: readonly ScreenLine[], colour: number): void {
    for (const line of lines) {
      this.lines.push({ ...line, colour: line.colour ?? colour });
    }
  }

  clear(): void {
    this.lines.length = 0;
  }

  draw(picture: IndexedBitmap): void {
    for (const { column, row, text, colour } of this.lines) {
      writeText(
        picture,
        this.glyphs,
        text,
        { column, row },
        { foreground: colour, background: GameParameters.colours.ground },
      );
    }
  }
}
