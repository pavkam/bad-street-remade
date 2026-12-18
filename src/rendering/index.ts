/*
 * The rendering system: a compositor of layers. It knows nothing of what it shows. Whoever has something
 * to show implements a `Layer`; the `Compositor` (compositor.ts) lays the layers over each other, the first
 * one at the back, and a `Presenter` puts the picture that comes out in front of somebody.
 *
 * A layer never meets a pixel. It says which part of the screen it covers (`frame`) and which part of its own
 * world is seen there (`view`), and it draws in the measure of that world: percents of the screen unless it
 * says otherwise, metres or the steps of a man if it does. Scrolling a layer is moving its view, and the size of
 * the picture that comes out is the compositor's alone.
 */

/** A width and a height. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Each row holds packed pixels from `colourOf` or `SCREEN_COLOURS.Transparent`. */
export interface Picture extends Size {
  readonly pixels: Uint32Array;
}

/** The game's screen size in pixels before the page scales it to fit. */
export const PICTURE_SIZE: Size = { width: 320, height: 200 };

/** A part of something: where its upper left corner is and how large it is. */
export interface Area extends Size {
  readonly left: number;
  readonly top: number;
}

/** Where a picture goes on a surface, in the surface's measure. */
export interface PicturePlace {
  readonly left: number;
  readonly top: number;
  /** How tall it stands there. */
  readonly height: number;
  /** How wide; without it the picture keeps its shape. */
  readonly width?: number;
  /** Whether it is turned left to right. */
  readonly mirrored?: boolean;
}

/** Draw a whole line as ink on transparent pixels. */
export type Font = (text: string) => Picture;

/** Where a line of text goes on a surface, in the surface's measure, and how it looks. */
export interface TextStyle {
  readonly font: Font;
  /** The place the text begins at, is centred on or ends at, as `align` says. */
  readonly x: number;
  readonly top: number;
  /** How tall the line is. */
  readonly height: number;
  /** Width of the whole line in surface units. By default the text keeps its aspect ratio. */
  readonly width?: number;
  /** `left` unless it says otherwise. */
  readonly align?: 'left' | 'centre' | 'right';
  /** The colour (0xRRGGBB) of the characters. */
  readonly colour: number;
  /** The colour behind them; without it what is behind the text shows. */
  readonly background?: number;
}

/** What a layer draws on. What leaves the layer's view is cut off. */
export interface Surface {
  /** Fills an area with one colour (0xRRGGBB); the whole view without one. */
  fill(colour: number, area?: Area): void;
  picture(picture: Picture, place: PicturePlace): void;
  text(text: string, style: TextStyle): void;
}

/** One of the things on the screen. It draws itself over the layers behind it. */
export interface Layer {
  /** The part of the screen it covers, in percents of the screen; all of it when it does not say. */
  readonly frame?: Area;
  /** The part of its own world that is seen in the frame; 0 to 100 both ways when it does not say. */
  readonly view?: Area;
  draw(surface: Surface): void;
}

/** The game decides when to compose. Every call redraws the same pixel buffer. */
export interface Compositor {
  readonly picture: Picture;
  readonly layers: readonly Layer[];
  compose(): Picture;
}

/** Puts pictures in front of somebody. */
export interface Presenter {
  present(picture: Picture): void;
}
