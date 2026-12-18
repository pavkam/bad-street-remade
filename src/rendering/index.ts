/*
 * The game decides when to compose and render. Layers describe where to draw in their own
 * coordinates. Only the compositor maps those coordinates to pixels.
 */

/** A width and a height. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Each row holds packed pixels from `colorOf` or `SCREEN_COLORS.Transparent`. */
export interface Picture extends Size {
  readonly pixels: Uint32Array<ArrayBuffer>;
}

/** An imported PNG, identified by its filename without the extension. */
export interface NamedPicture extends Picture {
  readonly name: string;
}

/** The game's screen size in pixels before the page scales it to fit. */
export const PICTURE_SIZE: Size = { width: 320, height: 200 };

/** Screens and source pictures must have whole, non-empty pixel dimensions. */
export function validateSize(size: Size): void {
  const { width, height } = size;

  if (typeof width !== 'number' || typeof height !== 'number') {
    throw new TypeError('Picture width and height must be numbers');
  }

  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isSafeInteger(width * height)
  ) {
    throw new RangeError('A picture needs positive whole pixel dimensions');
  }
}

/** Check the whole source before clipping can hide a truncated row. */
export function validatePicture(picture: Picture): void {
  validateSize(picture);

  if (!(picture.pixels instanceof Uint32Array)) {
    throw new TypeError('Picture pixels must be a Uint32Array');
  }

  if (picture.pixels.length !== picture.width * picture.height) {
    throw new RangeError('Picture dimensions do not match its pixels');
  }
}

/** A live RGBA view of exactly this picture. Copy it only when retaining a frame. */
export function rgbaBytes(picture: Picture): Uint8ClampedArray<ArrayBuffer> {
  validatePicture(picture);
  const { pixels } = picture;

  return new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.byteLength);
}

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

/** A font supplies a mask for a whole line. The surface chooses the ink color. */
export interface Font {
  /** Print a nonempty line on transparent pixels. The font may reuse a cached picture. */
  print(text: string): Picture;
}

/** Check a font without printing into the caller's canvas. */
export function validateFont(font: unknown): asserts font is Font {
  if (
    typeof font !== 'object' ||
    font === null ||
    !('print' in font) ||
    typeof font.print !== 'function'
  ) {
    throw new TypeError('Font must implement print(text)');
  }
}

/** Where a line of text goes on a surface, in the surface's measure, and how it looks. */
export interface TextStyle {
  /** The place the text begins at, is centred on or ends at, as `align` says. */
  readonly x: number;
  readonly top: number;
  /** How tall the line is. */
  readonly height: number;
  /** Width of the whole line in surface units. By default the text keeps its aspect ratio. */
  readonly width?: number;
  /** `left` unless it says otherwise. */
  readonly align?: 'left' | 'centre' | 'right';
  /** The color (0xRRGGBB) of the characters. */
  readonly color: number;
  /** The color behind them; without it what is behind the text shows. */
  readonly background?: number;
}

/** What a layer draws on. What leaves the layer's view is cut off. */
export interface Surface {
  /** Fills an area with one color (0xRRGGBB); the whole view without one. */
  fill(color: number, area?: Area): void;
  picture(picture: Picture, place: PicturePlace): void;
  text(text: string, font: Font, style: TextStyle): void;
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

/** Show the current picture synchronously. The game may reuse its pixels as soon as this returns. */
export interface Renderer {
  render(picture: Picture): void;
}
