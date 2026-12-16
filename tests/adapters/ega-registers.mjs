// The original EGA palette register values, as the DOS game programmed them. The shipped game
// keeps only the colours they produce (the first sixteen entries of assets/graphics/palette.json);
// this table is the proof.
export const ORIGINAL_EGA_PALETTE = [
  0x00, 0x3f, 0x04, 0x03, 0x05, 0x02, 0x01, 0x3e, 0x3c, 0x26, 0x3c, 0x38, 0x07, 0x3a, 0x39, 0x1b,
];

/** A register as the 4-bit RGBI index: colour bits 0-2, intensity from bit 4. */
export function rgbiOfEgaRegister(register) {
  return (register & 7) | ((register >>> 1) & 8);
}

const ON = 0xaa;
const DIM = 0x55;

/**
 * The colour of each 4-bit RGBI index (bits blue, green, red, intensity) as 0xRRGGBB: a set colour
 * bit is 0xaa and the intensity adds 0x55, except that the monitor shows dark yellow as brown.
 */
export const RGBI_RGB = Array.from({ length: 16 }, (_, index) => {
  const level = (bit) => (index & bit ? ON : 0) + (index & 8 ? DIM : 0);
  const brown = index === 6;

  return (level(4) << 16) | ((brown ? DIM : level(2)) << 8) | level(1);
});
