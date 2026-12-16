import type { IndexedBitmap } from '../../resources.js';

/** Copy a whole picture into another at `at` (its upper left), every pixel as it is. */
export function copyPicture(
  target: IndexedBitmap,
  source: IndexedBitmap,
  at: { readonly left: number; readonly top: number },
): void {
  if (at.left + source.width > target.width || at.top + source.height > target.height) {
    throw new RangeError('The picture does not fit where it is copied');
  }

  for (let y = 0; y < source.height; y++) {
    target.pixels.set(
      source.pixels.subarray(y * source.width, (y + 1) * source.width),
      (at.top + y) * target.width + at.left,
    );
  }
}
