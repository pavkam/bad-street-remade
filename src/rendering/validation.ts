import type { Font, Image, Size } from './index.js';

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

  if (typeof image.rgbaBytes !== 'function') {
    throw new TypeError('Image must implement rgbaBytes()');
  }

  if (image.name !== undefined && typeof image.name !== 'string') {
    throw new TypeError('image.name must be a string');
  }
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
