import { SCREEN_COLOURS } from '../rendering/colour.js';
import type { Area, Font, Layer, Surface } from '../rendering/index.js';

/** A line of text on the screen: where it stands, in percents of the screen, and what it says. */
export interface ScreenLine {
  /** The place it begins at, is centred on or ends at, as `align` says. */
  readonly x: number;
  readonly top: number;
  readonly text: string;
  readonly align?: 'centre' | 'right';
  /** The colour it is drawn in, where it is not the text's usual one. */
  readonly colour?: number;
}

/** A line of text is this tall, in percents of the screen. */
export const TEXT_HEIGHT = 4;

/** The text on the screen: the menu, a stage card, the high scores, the stage-complete banner. */
export class TextScreen implements Layer {
  /** The lines in the order they were shown; on the screen until `clear`. */
  readonly lines: ScreenLine[] = [];
  /** How far the text has been carried to the left, in percents of the screen. */
  private carried = (): number => 0;

  constructor(private readonly font: Font) {}

  get view(): Area {
    return { left: this.carried(), top: 0, width: 100, height: 100 };
  }

  /** Shows `lines` too. */
  show(lines: readonly ScreenLine[]): void {
    this.lines.push(...lines);
  }

  clear(): void {
    this.lines.length = 0;
    this.carried = () => 0;
  }

  /** From here on the text moves with the street that comes in, out of the screen. */
  leaveWith(camera: { readonly view: Area }): void {
    const { left } = camera.view;

    this.carried = () => ((camera.view.left - left) * 100) / camera.view.width;
  }

  draw(surface: Surface): void {
    for (const { text, colour = SCREEN_COLOURS.text, ...place } of this.lines) {
      surface.text(text, {
        ...place,
        font: this.font,
        height: TEXT_HEIGHT,
        colour,
        background: SCREEN_COLOURS.ground,
      });
    }
  }
}
