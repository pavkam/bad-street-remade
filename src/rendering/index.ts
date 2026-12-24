import { SCREEN_COLORS } from './color.js';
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
  /** No pixel is transparent and none will ever change. A surface may keep an enlarged copy. */
  readonly solid?: boolean;
  /** A live view of this image's bytes in RGBA order. Copy it to retain a frame. */
  rgbaBytes(): Uint8ClampedArray<ArrayBuffer>;
}

/** Wrap packed pixels without copying them. */
export function image(data: Omit<Image, 'rgbaBytes'>): Image {
  const result = { ...data, rgbaBytes };

  validateImage(result);

  if (result.solid && result.pixels.includes(SCREEN_COLORS.Transparent)) {
    throw new RangeError('A solid image has no transparent pixels');
  }

  return result;
}

/**
 * Join opaque images horizontally at native size. Each image brings its own colors.
 * Copy whole scanlines so a long strip needs just one allocation and no resampling.
 */
export function opaqueStrip(name: string, sections: readonly Image[]): Image {
  if (typeof name !== 'string' || !name.trim()) {
    throw new TypeError('name must identify the strip');
  }

  const first = sections[0];

  if (!first) {
    throw new RangeError('A strip needs at least one section');
  }

  let width = 0;
  const { height } = first;

  for (const section of sections) {
    validateImage(section);

    if (section.height !== height) {
      throw new RangeError('Sections must share a height');
    }

    if (section.pixels.includes(SCREEN_COLORS.Transparent)) {
      throw new RangeError('Sections must be opaque');
    }

    width += section.width;
  }

  const pixels = new Uint32Array(width * height);
  let left = 0;

  for (const section of sections) {
    for (let row = 0; row < height; row++) {
      const start = row * section.width;

      pixels.set(section.pixels.subarray(start, start + section.width), row * width + left);
    }

    left += section.width;
  }

  return image({ name, width, height, pixels, solid: true });
}

/** A part of something: where its upper left corner is and how large it is. */
export interface Area extends Size {
  readonly left: number;
  readonly top: number;
}

/** A font supplies a mask for a whole line. The surface chooses the ink color. */
export interface Font {
  /** Print a nonempty line on transparent pixels. The font may reuse a cached image. */
  print(text: string): Image;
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
  /** Draw from (x, y) at native size. Set one dimension to keep proportions or both to stretch. */
  draw(
    x: number,
    y: number,
    image: Image,
    extra?: {
      readonly width?: number;
      readonly height?: number;
      readonly mirrored?: boolean;
    },
  ): void;
  /** Anchor text at (x, y). The default is left-aligned yellow ink over the existing pixels. */
  draw(
    x: number,
    y: number,
    font: Font,
    text: string,
    extra?: {
      readonly width?: number;
      readonly height?: number;
      readonly align?: 'left' | 'centre' | 'right';
      /** Ink and optional background are 0xRRGGBB colors. */
      readonly color?: number;
      readonly background?: number;
    },
  ): void;
}

/** Show an image synchronously. The game may reuse its pixels as soon as this returns. */
export interface Renderer {
  /** Desired pixels for the next composition. Stills already have their own resolution. */
  readonly resolution?: Size | undefined;
  render(image: Image): void;
}

function rgbaBytes(this: Image): Uint8ClampedArray<ArrayBuffer> {
  validateImage(this);
  const { pixels } = this;

  return new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.byteLength);
}
