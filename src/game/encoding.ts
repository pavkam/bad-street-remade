/**
 * Byte arithmetic the original game relies on and that the browser version keeps where it
 * affects a result: wrapping at 256, testing the sign bit, and splitting BCD nibbles. Callers
 * with a domain type (artwork variants, actor slots, controls) use that type instead.
 */
/** The base of the score, the stage counter and the clock digits. */
export const DECIMAL_BASE = 10;
export const BYTE_MASK = 0xff;
/** The sign bit of a byte: free slots, "no lane" and negative scene steps set it. */
export const BYTE_HIGH_BIT = 0x80;
/** Wrap a value to a byte (0 to 255). */
export function toByte(value: number): number {
  return value & BYTE_MASK;
}

/** Whether a byte holds a negative number (its sign bit is set); `value` is 0 to 255. */
export function isNegativeByte(value: number): boolean {
  return value >= BYTE_HIGH_BIT;
}

/** A byte read as a signed number, -128 to 127. */
export function signedByte(value: number): number {
  return isNegativeByte(value) ? value - (BYTE_MASK + 1) : value;
}

export const WORD_MASK = 0xffff;
/** Packed BCD digits and joystick words. */
export const LOW_NIBBLE_MASK = 0x0f;

/** Read an element that must exist, which `noUncheckedIndexedAccess` otherwise makes optional. */
/** The value a table holds under a name; a name the table lacks is a bug in what registered it. */
export function requiredNamed<T>(values: Readonly<Record<string, T>>, name: string): T {
  const value = values[name];

  if (value === undefined) {
    throw new RangeError(`Missing data named ${name}`);
  }

  return value;
}

export function requiredAt<T>(values: ArrayLike<T>, index: number): T {
  const value = values[index];

  if (value === undefined) {
    throw new RangeError(`Missing data at index ${String(index)}`);
  }

  return value;
}
