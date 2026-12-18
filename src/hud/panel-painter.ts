import { SCREEN_COLOURS } from '../rendering/colour.js';
import type { Font, Picture, Surface } from '../rendering/index.js';
import { LINE_HEIGHT } from './layout.js';
import type { HudPictureName } from './pictures.js';

/** What the panel's parts draw with: the font and the bar pictures. */
export interface PanelLook {
  readonly font: Font;
  readonly pictures: ReadonlyMap<string, Picture>;
}

/** Where a text of the panel begins or, with `align: 'right'`, ends, and its colour. */
interface PanelText {
  readonly x: number;
  readonly top: number;
  readonly align?: 'right';
  readonly colour: number;
}

/** Draws text and bar pieces on the status panel; a part of the panel draws itself through it. */
export class PanelPainter {
  constructor(
    private readonly surface: Surface,
    private readonly look: PanelLook,
  ) {}

  text(text: string, place: PanelText): void {
    this.surface.text(text, {
      ...place,
      font: this.look.font,
      height: LINE_HEIGHT,
      background: SCREEN_COLOURS.ground,
    });
  }

  /** One piece of a bar. */
  piece(name: HudPictureName, left: number, top: number): void {
    const picture = this.look.pictures.get(name);

    if (picture === undefined) {
      throw new RangeError(`The panel has no picture ${name}`);
    }

    this.surface.picture(picture, { left, top, height: LINE_HEIGHT });
  }
}
