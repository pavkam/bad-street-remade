/** Screen colors in 0xRRGGBB and the transparent pixel used in pictures. */
export const SCREEN_COLORS = {
  /** Blue behind text and screens without a street. */
  ground: 0x0000aa,
  /** Yellow, the words on the panel and the screens. */
  text: 0xffff55,
  /** White, the panel's figures and the menu's title. */
  highlight: 0xffffff,
  /** Accents for keycaps, panels and score ranks. */
  cyan: 0x55ffff,
  coral: 0xff5555,
  ink: 0x000000,
  /** A packed pixel with zero alpha. Passing RGB zero to colorOf gives opaque black. */
  Transparent: 0,
} as const;

/**
 * The pixel of the opaque color `rgb` (0xRRGGBB): its red, green, blue and alpha bytes lie in
 * memory in that order, as a canvas holds them, so a picture is shown without converting it.
 */
export function colorOf(rgb: number): number {
  if (typeof rgb !== 'number') {
    throw new TypeError('RGB color must be a number');
  }

  if (!Number.isInteger(rgb) || rgb < 0 || rgb > RGB_MAX) {
    throw new RangeError('RGB color must be a whole number from 0 to 0xffffff');
  }

  const red = (rgb >>> RED_SHIFT) & CHANNEL_MAX;
  const green = (rgb >>> GREEN_SHIFT) & CHANNEL_MAX;
  const blue = rgb & CHANNEL_MAX;

  return (
    (LITTLE_ENDIAN
      ? (CHANNEL_MAX << ALPHA_SHIFT) | (blue << RED_SHIFT) | (green << GREEN_SHIFT) | red
      : (red << ALPHA_SHIFT) | (green << RED_SHIFT) | (blue << GREEN_SHIFT) | CHANNEL_MAX) >>> 0
  );
}

const RGB_MAX = 0xff_ffff;
const CHANNEL_MAX = 0xff;
const RED_SHIFT = 16;
const GREEN_SHIFT = 8;
const ALPHA_SHIFT = 24;
const LITTLE_ENDIAN = new Uint8Array(Uint32Array.of(1).buffer)[0] === 1;
