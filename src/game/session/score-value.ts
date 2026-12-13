import { BYTE_MASK, LOW_NIBBLE_MASK } from '../encoding.js';

declare const scoreBrand: unique symbol;

/**
 * A player's score. The original keeps six packed decimal digits, and its arithmetic is a
 * byte-wise decimal adjust, so a score is stored that way and only this module reads it.
 *
 * Every sweep of the verified rules (time bonus for both players and the hidden panel, lives 0-5,
 * scores around 49,999 and 99,999) ends on valid decimal digits, but the adjust is applied to an
 * operand that is not always a decimal byte, so valid digits are not guaranteed by construction.
 * Keeping the packed form preserves those results exactly instead of assuming them.
 */
export type Score = number & { readonly [scoreBrand]: never };

/** One decimal-adjusted addition: the two low bytes of the addend, as packed decimal. */
export interface ScoreAddition {
  low: number;
  middle: number;
}

const BYTE_BITS = 8;
const NIBBLE_BITS = 4;
const SCORE_DIGIT_COUNT = 6;
const DECIMAL_BASE = 10;
const PACKED_PAIR_BASE = 16;
const DECIMAL_DIGIT_MAX = 9;
const LOW_DIGIT_ADJUST = 0x06;
const HIGH_DIGIT_ADJUST = 0x60;
const LARGEST_PACKED_BYTE = 0x99;
const BYTES_BELOW_HIGH = 2;

export const NO_SCORE = 0 as Score;

/** Convert whole points (0 to 999,999) to a score. */
export function scoreFromPoints(points: number): Score {
  let packed = 0;

  for (let place = 0; place < SCORE_DIGIT_COUNT; place++) {
    const digit = Math.floor(points / DECIMAL_BASE ** place) % DECIMAL_BASE;

    packed += digit * PACKED_PAIR_BASE ** place;
  }

  return packed as Score;
}

/** Read a score back as whole points. */
export function pointsOf(score: Score): number {
  return scoreDigits(score).reduce((points, digit) => points * DECIMAL_BASE + digit, 0);
}

/** The six decimal digits of a score, most significant first, as the panel draws them. */
export function scoreDigits(score: Score): number[] {
  return Array.from(
    { length: SCORE_DIGIT_COUNT },
    (_, place) => (score >>> ((SCORE_DIGIT_COUNT - 1 - place) * NIBBLE_BITS)) & LOW_NIBBLE_MASK,
  );
}

/** Order two scores as the high-score table does: negative when `first` is lower. */
export function compareScores(first: Score, second: Score): number {
  return first - second;
}

/** The addend for an award of whole points below 10,000. */
export function additionForPoints(points: number): ScoreAddition {
  return {
    low: packedPair(points % 100),
    middle: packedPair(Math.floor(points / 100)),
  };
}

/** The addend for one decimal digit in the ones place. */
export function additionForOnes(digit: number): ScoreAddition {
  return { low: digit, middle: 0 };
}

/**
 * The addend for one decimal digit in the tens place. `middleOperand` is added to the middle
 * byte as it stands, without being read as decimal digits.
 */
export function additionForTens(digit: number, middleOperand: number): ScoreAddition {
  return { low: digit * PACKED_PAIR_BASE, middle: middleOperand };
}

/** The addend for one decimal digit in the hundreds place, which lands in the middle byte. */
export function additionForHundreds(digit: number): ScoreAddition {
  return { low: 0, middle: digit };
}

function packedPair(value: number): number {
  return Math.floor(value / DECIMAL_BASE) * PACKED_PAIR_BASE + (value % DECIMAL_BASE);
}

function addDecimalByte(
  inputLeft: number,
  inputRight: number,
  incoming: boolean,
): { digit: number; carry: boolean } {
  const left = inputLeft & BYTE_MASK;
  const right = inputRight & BYTE_MASK;
  const ones = (left & LOW_NIBBLE_MASK) + (right & LOW_NIBBLE_MASK) + Number(incoming);
  const sum = left + right + Number(incoming);
  const carry = sum > LARGEST_PACKED_BYTE;
  // Apply each packed-decimal correction once, even for operands that are not decimal bytes.
  const adjusted =
    sum + (ones > DECIMAL_DIGIT_MAX ? LOW_DIGIT_ADJUST : 0) + (carry ? HIGH_DIGIT_ADJUST : 0);

  return { digit: adjusted & BYTE_MASK, carry };
}

/**
 * Add with byte-wise decimal adjust, carrying through the low, middle and high bytes. The
 * addend's middle byte is not required to be decimal; the time-bonus rule depends on that.
 */
export function addToScore(score: Score, addition: ScoreAddition): Score {
  const low = addDecimalByte(addition.low, score, false);
  const middle = addDecimalByte(addition.middle, score >>> BYTE_BITS, low.carry);
  const high = addDecimalByte(0, score >>> (BYTE_BITS * BYTES_BELOW_HIGH), middle.carry);

  return ((high.digit << (BYTE_BITS * BYTES_BELOW_HIGH)) |
    (middle.digit << BYTE_BITS) |
    low.digit) as Score;
}

const EXTRA_LIFE_HIGH_BYTES = [0x05, 0x10] as const;

/** Whether the score is in the fifty-thousands or from one hundred thousand up, where lives are awarded. */
export function isInExtraLifeBand(score: Score): boolean {
  const high = (score >>> (BYTE_BITS * BYTES_BELOW_HIGH)) & BYTE_MASK;

  return EXTRA_LIFE_HIGH_BYTES.some((band) => band === high);
}
