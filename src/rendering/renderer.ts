import { type Bitmap, createPicture, lineStart, PICTURE_SIZE, writeText } from './drawing.js';
import type { Panoramas } from './panorama.js';
import { GameParameters } from '../parameters.js';
import { PANEL_HEIGHT } from '../hud/hud.js';
import type { ScreenLine } from './font.js';

/** The rows the frame shake displaces. */
const SHAKE_ROWS = 4;

/** One of the things the screen shows. It draws into the picture, over what the layers before it drew. */
export interface Layer {
  draw(picture: Bitmap): void;
}

/** Shared character, interface and sprite pictures in their visible pixel order. */
export interface GameArtwork {
  /** One 8 × 8 picture per font tile code. */
  glyphs: readonly Bitmap[];
  splash: Bitmap;
  title: Bitmap;
  /** Every pose's picture, by the pose's image name (`player/walk-wide`). */
  sprites: ReadonlyMap<string, Bitmap>;
  /** The status panel's bar pieces, by name (`HudPicture`). */
  hud: ReadonlyMap<string, Bitmap>;
  /** Every street picture, by its name (`assets/graphics/panoramas`). */
  panoramas: Panoramas;
}

/** Draws the game's picture: every layer, whole and in order, each frame. */
export class Renderer {
  /** The picture as it was last drawn. */
  readonly picture = createPicture(PICTURE_SIZE.width, PICTURE_SIZE.height);
  /** The rows a shake pushed off the bottom of the picture. */
  private shaken = new Uint32Array(0);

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

  constructor(private readonly glyphs: readonly Bitmap[]) {}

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
