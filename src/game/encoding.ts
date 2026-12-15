/**
 * The whole-number rules the game keeps where they change what the player sees: a count that wraps
 * after 255 (`toByte`), a step that is signed and at most 127 either way (`signedByte`), and the
 * low four bits of a number (`LOW_NIBBLE_MASK`). The DOS game kept each of these in one byte,
 * which is why the limits are 256 and 128; the names say "byte" for that reason only. Callers with
 * a domain type (artwork variants, actor slots, controls) use that type instead.
 */
/** The base of the score, the stage counter and the clock digits. */
export const DECIMAL_BASE = 10;
export const BYTE_MASK = 0xff;
/** The number from which a byte counts as negative: 128 and up are the negative half of a signed step. */
export const BYTE_HIGH_BIT = 0x80;
/** Wrap a count or position to 0 to 255, as a sum that overflows starts again from zero. */
export function toByte(value: number): number {
  return value & BYTE_MASK;
}

/** Whether a stored 0 to 255 value stands for a negative number (128 and up). */
export function isNegativeByte(value: number): boolean {
  return value >= BYTE_HIGH_BIT;
}

/** A stored 0 to 255 value read as a signed number, -128 to 127. */
export function signedByte(value: number): number {
  return isNegativeByte(value) ? value - (BYTE_MASK + 1) : value;
}

export const WORD_MASK = 0xffff;
/** The low four bits of a number: one decimal digit of a packed score, or one colour of a pair. */
export const LOW_NIBBLE_MASK = 0x0f;

/** The value a table holds under a name; a name the table lacks is a bug in what registered it. */
export function requiredNamed<T>(values: Readonly<Record<string, T>>, name: string): T {
  const value = values[name];

  if (value === undefined) {
    throw new RangeError(`Missing data named ${name}`);
  }

  return value;
}

/** Read an element that must exist, which `noUncheckedIndexedAccess` otherwise makes optional. */
export function requiredAt<T>(values: ArrayLike<T>, index: number): T {
  const value = values[index];

  if (value === undefined) {
    throw new RangeError(`Missing data at index ${String(index)}`);
  }

  return value;
}
