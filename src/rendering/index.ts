/** A width and a height. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Each row holds packed pixels from `colorOf` or `SCREEN_COLORS.Transparent`. */
export interface Image extends Size {
  readonly pixels: Uint32Array<ArrayBuffer>;
}

/** An imported PNG, identified by its filename without the extension. */
export interface NamedImage extends Image {
  readonly name: string;
}

/** Screens and source pictures must have whole, non-empty pixel dimensions. */
export function validateSize(size: Size): void {
  const { width, height } = size;

  if (typeof width !== 'number' || typeof height !== 'number') {
    throw new TypeError('Image width and height must be numbers');
  }

  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isSafeInteger(width * height)
  ) {
    throw new RangeError('An image needs positive whole pixel dimensions');
  }
}

/** Check the whole source before clipping can hide a truncated row. */
export function validateImage(image: Image): void {
  validateSize(image);

  if (!(image.pixels instanceof Uint32Array)) {
    throw new TypeError('Image pixels must be a Uint32Array');
  }

  if (image.pixels.length !== image.width * image.height) {
    throw new RangeError('Image dimensions do not match its pixels');
  }
}

/** A live RGBA view of exactly this image. Copy it only when retaining a frame. */
export function rgbaBytes(image: Image): Uint8ClampedArray<ArrayBuffer> {
  validateImage(image);

  const { pixels } = image;

  return new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.byteLength);
}

/** A part of something: where its upper left corner is and how large it is. */
export interface Area extends Size {
  readonly left: number;
  readonly top: number;
}

/** Where an image goes on a surface, in the surface's measure. */
export interface ImagePlace {
  readonly left: number;
  readonly top: number;
  /** How tall it stands there. */
  readonly height: number;
  /** How wide; without it the image keeps its shape. */
  readonly width?: number;
  /** Whether it is turned left to right. */
  readonly mirrored?: boolean;
}

/** A font supplies a mask for a whole line. The surface chooses the ink color. */
export interface Font {
  /** Print a nonempty line on transparent pixels. The font may reuse a cached image. */
  print(text: string): Image;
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

/**
 * An image that accepts drawing commands. The default coordinates span 0 to 100 on each axis.
 * A view changes drawing coordinates and clipping while sharing the full image and its pixels.
 */
export interface Surface extends Image {
  /** Map an area to a frame in percentages of the full image. The default frame covers it all. */
  view(area: Area, frame?: Area): Surface;
  /** Fill an area or the entire current view. */
  fill(color: number, area?: Area): void;
  image(source: Image, place: ImagePlace): void;
  text(text: string, font: Font, style: TextStyle): void;
}

/** Show an image synchronously. The game may reuse its pixels as soon as this returns. */
export interface Renderer {
  render(image: Image): void;
}
