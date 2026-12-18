import { validateImage } from './validation.js';

/** A width and a height. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Each row holds packed pixels from `colorOf` or `SCREEN_COLORS.Transparent`. */
export interface Image extends Size {
  /** Imported PNGs use their filename without the extension for artwork replacements. */
  readonly name?: string;
  readonly pixels: Uint32Array<ArrayBuffer>;
  /** A live view of this image's bytes in RGBA order. Copy it to retain a frame. */
  rgbaBytes(): Uint8ClampedArray<ArrayBuffer>;
}

/** Wrap packed pixels without copying them. */
export function image(data: Omit<Image, 'rgbaBytes'>): Image {
  const result = { ...data, rgbaBytes };

  validateImage(result);

  return result;
}

/** A part of something: where its upper left corner is and how large it is. */
export interface Area extends Size {
  readonly left: number;
  readonly top: number;
}

/**
 * Place an image at the origin unless a position is given. One dimension preserves its
 * proportions, both stretch it to fit, and neither draws it at its native pixel size.
 */
export interface DrawGeometry {
  readonly left?: number;
  readonly top?: number;
  readonly width?: number;
  readonly height?: number;
  /** Flip the image horizontally. */
  readonly mirrored?: boolean;
}

/** A font supplies a mask for a whole line. The surface chooses the ink color. */
export interface Font {
  /** Print a nonempty line on transparent pixels. The font may reuse a cached image. */
  print(text: string): Image;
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
  image(source: Image, geometry?: DrawGeometry): void;
  text(text: string, font: Font, style: TextStyle): void;
}

/** Show an image synchronously. The game may reuse its pixels as soon as this returns. */
export interface Renderer {
  render(image: Image): void;
}

function rgbaBytes(this: Image): Uint8ClampedArray<ArrayBuffer> {
  validateImage(this);
  const { pixels } = this;

  return new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.byteLength);
}
