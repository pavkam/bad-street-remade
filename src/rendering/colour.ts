/** Screen colours in 0xRRGGBB and the transparent pixel used in pictures. */
export const SCREEN_COLOURS = {
  /** Blue, behind the status panel, the text and every screen without a street. */
  ground: 0x0000aa,
  /** Yellow, the words on the panel and the screens. */
  text: 0xffff55,
  /** White, the panel's figures and the menu's title. */
  highlight: 0xffffff,
  /** A packed pixel with zero alpha. Passing RGB zero to colourOf gives opaque black. */
  Transparent: 0,
} as const;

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
