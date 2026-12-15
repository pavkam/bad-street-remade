/** A sprite bitmap's width in pixels and its number of rows. */
export interface BitmapSize {
  readonly width: number;
  readonly rows: number;
}

const WIDTH_OFFSET = 18;
const HEIGHT_OFFSET = 22;
const HEADER_BYTES = 26;

/** The size a bitmap file declares in its header (the pixels are decoded where they are drawn). */
export function bitmapSize(bytes: Uint8Array): BitmapSize {
  if (bytes.length < HEADER_BYTES) {
    throw new RangeError('Truncated bitmap header');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  return {
    width: view.getInt32(WIDTH_OFFSET, true),
    rows: Math.abs(view.getInt32(HEIGHT_OFFSET, true)),
  };
}
