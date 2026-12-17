// How the status panel's parts paint: text in the font on the ground colour, and the bar pieces as
// pictures.
import type { Layer, TextPlace } from '../rendering/screen.js';
import { type Bitmap, copyPicture, SCREEN_COLOURS } from '../rendering/drawing.js';
import type { Font } from '../rendering/font.js';

/**
 * The status panel's bar pieces, as pictures (`assets/graphics/hud/<name>.png`, built into the game like
 * the sprites): a gauge's segment filled or depleted and its end cap, one life and the end cap of the
 * lives bar. Each is one glyph cell in the scene's own colours.
 */
export const hudPictureNames = [
  'stamina-filled',
  'stamina-depleted',
  'stamina-end',
  'life',
  'lives-end',
] as const;

export type HudPictureName = (typeof hudPictureNames)[number];

/** What the panel's parts draw with: the font and the bar pictures. */
export interface PanelLook {
  readonly font: Font;
  readonly pictures: ReadonlyMap<string, Bitmap>;
}

/** A part of the status panel: a layer fixed on the screen, above the ones before it. */
export abstract class PanelLayer implements Layer {
  readonly scrollFactor = 0;
  readonly shakes = false;

  constructor(private readonly look: PanelLook) {}

  draw(picture: Bitmap): void {
    this.paint(new PanelPainter(picture, this.look.font, this.look.pictures));
  }

  protected abstract paint(painter: PanelPainter): void;
}

/** Paints onto one frame's picture; a part draws itself through it. */
export class PanelPainter {
  constructor(
    private readonly picture: Bitmap,
    private readonly font: Font,
    private readonly pictures: ReadonlyMap<string, Bitmap>,
  ) {}

  text(at: TextPlace, content: string, colour: number): void {
    this.font.draw(this.picture, at, content, {
      foreground: colour,
      background: SCREEN_COLOURS.ground,
    });
  }

  /** One bar piece, in the cell at `at`. */
  bar(at: TextPlace, name: HudPictureName): void {
    const bitmap = this.pictures.get(name);

    if (bitmap === undefined) {
      throw new RangeError(`The panel has no picture ${name}`);
    }

    copyPicture(this.picture, bitmap, {
      left: at.column * bitmap.width,
      top: at.row * bitmap.height,
    });
  }
}
