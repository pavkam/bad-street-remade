// The original's packed-decimal score arithmetic, kept for tests only. The browser build holds a
// score as six decimal places (src/game/session/score-value.ts); this is the byte-wise form it
// replaced, so tests can prove the place-wise rule gives the same results for every operand.
const BYTE_MASK = 0xff;
const NIBBLE_MASK = 0x0f;

/** One decimal-adjusted byte addition, as the original's low, middle and high additions do it. */
export function addDecimalByte(inputLeft, inputRight, incoming) {
  const left = inputLeft & BYTE_MASK;
  const right = inputRight & BYTE_MASK;
  const ones = (left & NIBBLE_MASK) + (right & NIBBLE_MASK) + Number(incoming);
  const sum = left + right + Number(incoming);
  const carry = sum > 0x99;
  const adjusted = sum + (ones > 9 ? 0x06 : 0) + (carry ? 0x60 : 0);

  return { digit: adjusted & BYTE_MASK, carry };
}

/** The packed score after adding the two low bytes of an addend (the original's three-byte add). */
export function addPacked(score, { low, middle }) {
  const lowResult = addDecimalByte(low, score, false);
  const middleResult = addDecimalByte(middle, score >>> 8, lowResult.carry);
  const highResult = addDecimalByte(0, score >>> 16, middleResult.carry);

  return (highResult.digit << 16) | (middleResult.digit << 8) | lowResult.digit;
}

/** A packed score from whole points, one decimal digit to a nibble. */
export function packedFromPoints(points) {
  return Number.parseInt(String(points).padStart(6, '0'), 16);
}

/** The six places of a packed score, most significant first. */
export function placesOfPacked(packed) {
  return Array.from({ length: 6 }, (_, place) => (packed >>> ((5 - place) * 4)) & NIBBLE_MASK);
}

/** A packed score from six places, most significant first. */
export function packedFromPlaces(places) {
  return places.reduce((packed, place) => packed * 16 + place, 0);
}
