/* The pictures of the build's files: their numbers turned into colours. */
import { colourOf, HOLE } from '../rendering/colour.js';
import type { Picture } from '../rendering/index.js';
import { requiredAt } from '../utils.js';
import type { BuiltPictures, PictureEntry } from './index.js';

/** A picture of a built module: its numbers in the module's blob, turned into its colours. */
export function pictureOf(module: BuiltPictures, entry: PictureEntry): Picture {
  return bitmapOf(
    entry.width,
    entry.height,
    module.data.subarray(entry.offset, entry.offset + entry.width * entry.height),
    entry.colours,
    entry.transparent,
  );
}

/**
 * A picture from a file's numbers: each pixel the colour its number names in `colours` (0xRRGGBB),
 * the `transparent` number a hole.
 */
export function bitmapOf(
  width: number,
  height: number,
  numbers: Uint8Array,
  colours: readonly number[],
  transparent?: number,
): Picture {
  const table = colours.map(colourOf);
  const pixels = new Uint32Array(numbers.length);

  for (const [at, number] of numbers.entries()) {
    pixels[at] = number === transparent ? HOLE : requiredAt(table, number);
  }

  return { width, height, pixels };
}
