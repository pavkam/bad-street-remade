/**
 * Byte arithmetic that the original performs in registers and that the browser port keeps where
 * it affects a result: wrapping at 256, testing the sign bit, and splitting BCD nibbles. Callers
 * with a domain type (artwork variants, actor slots, controls) use that type instead.
 */
export const BYTE_MASK = 0xff;
/** The sign bit of a byte: free slots, "no lane" and negative scene steps set it. */
export const BYTE_HIGH_BIT = 0x80;
export const WORD_MASK = 0xffff;
/** Packed BCD digits and joystick words. */
export const LOW_NIBBLE_MASK = 0x0f;
export const HIGH_NIBBLE_MASK = 0xf0;

/** Read an element that must exist, which `noUncheckedIndexedAccess` otherwise makes optional. */
export function requiredAt<T>(values: ArrayLike<T>, index: number): T {
  const value = values[index];

  if (value === undefined) {
    throw new RangeError(`Missing data at index ${String(index)}`);
  }

  return value;
}
