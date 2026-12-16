/**
 * The whole-number rules the game keeps where they change what the player sees: a count that wraps
 * after 255 (`toByte`) and the low four bits of a number (`LOW_NIBBLE_MASK`). The original kept
 * each of these in one byte, which is why the limit is 256; the names say "byte" for that reason only. Callers with
 * a domain type (artwork variants, actor slots, controls) use that type instead.
 */
/** The base of the score, the stage counter and the clock digits. */
export const DECIMAL_BASE = 10;
export const BYTE_MASK = 0xff;

/** Wrap a count or position to 0 to 255, as a sum that overflows starts again from zero. */
export function toByte(value: number): number {
  return value & BYTE_MASK;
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
