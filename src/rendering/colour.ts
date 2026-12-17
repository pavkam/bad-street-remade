/** The pixel where a picture has a hole: nothing is drawn there. */
export const HOLE = 0;

const CHANNEL_MAX = 0xff;
const RED_SHIFT = 16;
const GREEN_SHIFT = 8;
const ALPHA_SHIFT = 24;
const LITTLE_ENDIAN = new Uint8Array(Uint32Array.of(1).buffer)[0] === 1;

/**
 * The pixel of the opaque colour `rgb` (0xRRGGBB): its red, green, blue and alpha bytes lie in
 * memory in that order, as a canvas holds them, so a picture is shown without converting it.
 */
export function colourOf(rgb: number): number {
  const red = (rgb >>> RED_SHIFT) & CHANNEL_MAX;
  const green = (rgb >>> GREEN_SHIFT) & CHANNEL_MAX;
  const blue = rgb & CHANNEL_MAX;

  return (
    (LITTLE_ENDIAN
      ? (CHANNEL_MAX << ALPHA_SHIFT) | (blue << RED_SHIFT) | (green << GREEN_SHIFT) | red
      : (red << ALPHA_SHIFT) | (green << RED_SHIFT) | (blue << GREEN_SHIFT) | CHANNEL_MAX) >>> 0
  );
}
