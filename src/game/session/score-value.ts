import { DECIMAL_BASE } from '../encoding.js';

declare const scoreBrand: unique symbol;

/**
 * A player's score: six decimal places, most significant first, each held as a number 0 to 15.
 *
 * The original keeps the score as three packed decimal bytes and adds with a byte-wise decimal
 * adjust (`addWithDecimalAdjust`). The adjust is applied to operands that are not always decimal
 * (the time bonus adds a lives-bar tile index to the thousands and hundreds places), so a place
 * can end on a value from 10 to 15. That is observable: the panel draws the tile of whatever value
 * the place holds, and later additions continue from it. Places hold the original's values rather
 * than the decimal digits a plain integer would normalise them to.
 *
 * Reach (measured, #649): no recorded tape produces a place above nine (300 time-bonus additions across the
 * tapes were all decimal). The alias fires in real play only when an extra life is awarded inside the time-bonus
 * loop with fewer than five lives, which hands the lives-bar tile to the tens addition; that needs a score near
 * 50,000 or 100,000 at a stage end, which no tape reaches. Only tests/score-places.test.mjs (through
 * tests/adapters/bcd-score.mjs) exercises it, against the original's byte-wise form.
 */
export type Score = readonly number[] & { readonly [scoreBrand]: never };

/** What a place can hold: the original stored a place in a nibble. */
const PLACE_BASE = 16;
/** A place above this is carried out by the decimal adjust. */
const LARGEST_DECIMAL_PLACE = 9;
/** The decimal adjust of a place that passed nine: the six values from ten to fifteen. */
const DECIMAL_ADJUST = 6;

/** A score is six decimal places. */
export const SCORE_PLACES = 6;
/** Places counted from the ones place, which is the last of the six. */
const HUNDREDS_PLACE = 2;
const THOUSANDS_PLACE = 3;
const placeIndex = (placeFromOnes: number): number => SCORE_PLACES - 1 - placeFromOnes;
/** An award of whole points stays below the ten-thousands place. */
const AWARD_LIMIT = DECIMAL_BASE ** (THOUSANDS_PLACE + 1);
/** The places in the original's byte-wise addition: ones and tens, hundreds and thousands, ... */
const PLACES_PER_ADJUSTED_PAIR = 2;

const asScore = (places: number[]): Score => places as unknown as Score;

export const NO_SCORE: Score = asScore(Array.from({ length: SCORE_PLACES }, () => 0));

/** Convert whole points (0 to 999,999) to a score. */
export function scoreFromPoints(points: number): Score {
  return asScore(
    Array.from(
      { length: SCORE_PLACES },
      (_, index) => Math.floor(points / DECIMAL_BASE ** (SCORE_PLACES - 1 - index)) % DECIMAL_BASE,
    ),
  );
}

/** Whether no points have been scored. */
export function isNoScore(score: Score): boolean {
  return score.every((place) => place === 0);
}

/** Order two scores as the high-score table does: negative when `first` is lower. */
export function compareScores(first: Score, second: Score): number {
  for (const [index, place] of first.entries()) {
    const difference = place - (second[index] ?? 0);

    if (difference !== 0) {
      return difference;
    }
  }

  return 0;
}

/** What one award adds: a value for each place, in the same order as a score. */
export type ScoreAddition = Score;

/** The addend for an award of whole points below 10,000. */
export function additionForPoints(points: number): ScoreAddition {
  return scoreFromPoints(points % AWARD_LIMIT);
}

function additionAt(placeFromOnes: number, value: number): ScoreAddition {
  return asScore(
    Array.from({ length: SCORE_PLACES }, (_, index) =>
      index === placeIndex(placeFromOnes) ? value : 0,
    ),
  );
}

/** The addend for one decimal digit in the ones place. */
export function additionForOnes(digit: number): ScoreAddition {
  return additionAt(0, digit);
}

/**
 * The addend for one decimal digit in the tens place. `barCell` is the lives-bar tile index the
 * time bonus feeds into the thousands and hundreds places as it stands, without reading it as
 * decimal digits (a cell of 0x6d adds 7,300 after the adjust; see `addWithDecimalAdjust`).
 */
export function additionForTens(digit: number, barCell: number): ScoreAddition {
  const addition = [...additionAt(1, digit)];

  addition[placeIndex(HUNDREDS_PLACE)] = barCell % PLACE_BASE;
  addition[placeIndex(THOUSANDS_PLACE)] = Math.floor(barCell / PLACE_BASE);

  return asScore(addition);
}

/** The addend for one decimal digit in the hundreds place. */
export function additionForHundreds(digit: number): ScoreAddition {
  return additionAt(HUNDREDS_PLACE, digit);
}

/**
 * Add two places at once, as the original's decimal-adjusted byte does (provenance: the score
 * additions of the executable's award routine and its time-bonus loop; tests/adapters/bcd-score.mjs
 * keeps the byte-wise form and the exhaustive comparison is tests/score-places.test.mjs).
 *
 * - The lower place is adjusted by six when its sum passes nine, and the overflow (the sum past
 *   fifteen) carries into the upper place.
 * - The pair carries out when its unadjusted two-place value passes 99, comparing the pair as a
 *   whole: the upper places' sum is counted in sixteens, so a lower place that passed fifteen
 *   (possible when an operand holds a value above nine) can tip it over.
 * - A carrying pair adds six to its upper place.
 */
function addPair(
  lower: number,
  upper: number,
  addendLower: number,
  addendUpper: number,
  carryIn: boolean,
): { lower: number; upper: number; carry: boolean } {
  const lowerSum = lower + addendLower + Number(carryIn);
  const upperSum = upper + addendUpper;
  const carry =
    (upperSum - LARGEST_DECIMAL_PLACE) * PLACE_BASE + (lowerSum - LARGEST_DECIMAL_PLACE) > 0;
  const adjustedLower = lowerSum + (lowerSum > LARGEST_DECIMAL_PLACE ? DECIMAL_ADJUST : 0);

  return {
    lower: adjustedLower % PLACE_BASE,
    upper:
      (upperSum + Math.floor(adjustedLower / PLACE_BASE) + (carry ? DECIMAL_ADJUST : 0)) %
      PLACE_BASE,
    carry,
  };
}

/**
 * Add with the original's place-wise decimal adjust, carrying from the ones and tens up through
 * the hundreds and thousands to the ten-thousands and hundred-thousands. The addend's places are
 * not required to be decimal; the time-bonus rule depends on that.
 */
export function addWithDecimalAdjust(score: Score, addition: ScoreAddition): Score {
  const places = [...score];
  let carry = false;

  for (let pair = 0; pair < SCORE_PLACES / PLACES_PER_ADJUSTED_PAIR; pair++) {
    const lowerIndex = SCORE_PLACES - 1 - pair * PLACES_PER_ADJUSTED_PAIR;
    const upperIndex = lowerIndex - 1;
    const result = addPair(
      places[lowerIndex] ?? 0,
      places[upperIndex] ?? 0,
      addition[lowerIndex] ?? 0,
      addition[upperIndex] ?? 0,
      carry,
    );

    places[lowerIndex] = result.lower;
    places[upperIndex] = result.upper;
    carry = result.carry;
  }

  return asScore(places);
}

/**
 * The two bands of the score in which a life is awarded, by the two top places: 50,000 to 59,999
 * and 100,000 to 109,999 (hundred-thousands place, then ten-thousands place).
 */
const EXTRA_LIFE_BANDS: readonly (readonly [number, number])[] = [
  [0, 5],
  [1, 0],
];

/** Whether the score is in a band where a life is awarded (see `EXTRA_LIFE_BANDS`). */
export function isInExtraLifeBand(score: Score): boolean {
  const [hundredThousands, tenThousands] = score;

  return EXTRA_LIFE_BANDS.some(
    ([bandHundredThousands, bandTenThousands]) =>
      hundredThousands === bandHundredThousands && tenThousands === bandTenThousands,
  );
}
