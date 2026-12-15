// The original EGA palette register values, as the DOS game programmed them. The shipped game
// keeps only the colours they produce (EGA_RGB); this table is the proof.
export const ORIGINAL_EGA_PALETTE = [
  0x00, 0x3f, 0x04, 0x03, 0x05, 0x02, 0x01, 0x3e, 0x3c, 0x26, 0x3c, 0x38, 0x07, 0x3a, 0x39, 0x1b,
];

/** A register as the 4-bit RGBI index: colour bits 0-2, intensity from bit 4. */
export function rgbiOfEgaRegister(register) {
  return (register & 7) | ((register >>> 1) & 8);
}
