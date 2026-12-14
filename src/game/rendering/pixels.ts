/** Copy a run of pixels between layers, or within one when the ranges are apart. */
export function copyPixels(
  source: Uint8Array,
  destination: Uint8Array,
  sourceOffset: number,
  destinationOffset: number,
  count: number,
): void {
  destination.set(source.subarray(sourceOffset, sourceOffset + count), destinationOffset);
}

export function fillPixels(
  surface: Uint8Array,
  offset: number,
  count: number,
  color: number,
): void {
  surface.fill(color, offset, offset + count);
}
