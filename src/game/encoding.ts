export const BYTE_MASK = 0xff;
export const BYTE_HIGH_BIT = 0x80;
export const WORD_MASK = 0xffff;
export const WORD_HIGH_BIT = 0x8000;
export const LOW_NIBBLE_MASK = 0x0f;
export const HIGH_NIBBLE_MASK = 0xf0;
export const BITS_PER_BYTE = 8;
export function requiredAt<T>(values: ArrayLike<T>, index: number): T {
  const value = values[index];

  if (value === undefined) {
    throw new RangeError(`Missing data at index ${String(index)}`);
  }

  return value;
}
