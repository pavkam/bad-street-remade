import assert from 'node:assert/strict';
import test from 'node:test';
import {
  additionForHundreds,
  additionForOnes,
  additionForPoints,
  additionForTens,
  addWithDecimalAdjust,
  compareScores,
  isInExtraLifeBand,
  isNoScore,
  NO_SCORE,
  scoreFromPoints,
} from '../dist/game/session/score-value.js';
import {
  addDecimalByte,
  addPacked,
  packedFromPlaces,
  packedFromPoints,
  placesOfPacked,
} from './adapters/bcd-score.mjs';

// The score is six decimal places added with the original's decimal adjust; the byte-wise packed
// form it replaced is kept in tests/adapters/bcd-score.mjs, and these tests prove the two agree.

/** The packed addend (low and middle bytes) the old code took, as the place addend. */
const additionOfBytes = (low, middle) => placesOfPacked((middle << 8) | low);

test('the place-wise pair adds exactly as the byte-wise decimal adjust, for every byte operand', () => {
  for (let left = 0; left < 256; left++) {
    for (let right = 0; right < 256; right++) {
      for (const carry of [false, true]) {
        const old = addDecimalByte(left, right, carry);
        // One pair of places through the public addition: ones and tens carry-in cannot be set,
        // so use the middle pair, whose carry-in comes from the low pair.
        const score = placesOfPacked(right << 8);
        const addition = additionOfBytes(carry ? 0x99 : 0, left);
        const added = addWithDecimalAdjust(score, addition);

        // A carry-in is made by overflowing the low pair: 0x99 + 0x01 in the score's low byte.
        const withCarry = carry
          ? addWithDecimalAdjust(placesOfPacked((right << 8) | 0x01), additionOfBytes(0x99, left))
          : added;

        assert.equal(
          (packedFromPlaces(withCarry) >>> 8) & 0xff,
          old.digit,
          `left ${left} right ${right} carry ${carry}`,
        );
      }
    }
  }
});

// The pair test above covers every byte operand and carry; these run whole additions, which are
// three of those pairs in a row, over the scores.
const barCells = [0, 80, 81, 109, 110];

test('every bar cell value and tens digit adds as the packed original did, over sampled scores', () => {
  for (let points = 0; points < 1_000_000; points += 997) {
    const packed = packedFromPoints(points);
    const score = scoreFromPoints(points);

    for (let digit = 0; digit < 10; digit++) {
      for (let cell = 0; cell < 256; cell++) {
        assert.equal(
          packedFromPlaces(addWithDecimalAdjust(score, additionForTens(digit, cell))),
          addPacked(packed, { low: digit * 16, middle: cell }),
          `score ${points} digit ${digit} cell ${cell}`,
        );
      }
    }
  }
});

test('the cells a lives bar leaves (0, 80, 81, 109, 110) agree for every score and every tens digit', () => {
  for (let points = 0; points < 1_000_000; points++) {
    const packed = packedFromPoints(points);
    const score = scoreFromPoints(points);
    // Every score with the digits at the ends; all ten digits for one score in eleven.
    const digits = points % 11 === 0 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [0, 9];

    for (const cell of barCells) {
      for (const digit of digits) {
        assert.equal(
          packedFromPlaces(addWithDecimalAdjust(score, additionForTens(digit, cell))),
          addPacked(packed, { low: digit * 16, middle: cell }),
          `score ${points} digit ${digit} cell ${cell}`,
        );
      }
    }
  }
});

test('points, ones and hundreds additions agree with the packed form, and reach non-decimal scores', () => {
  for (let points = 0; points < 1_000_000; points += 13) {
    const packed = packedFromPoints(points);
    const score = scoreFromPoints(points);

    for (let digit = 0; digit < 10; digit++) {
      assert.equal(
        packedFromPlaces(addWithDecimalAdjust(score, additionForOnes(digit))),
        addPacked(packed, { low: digit, middle: 0 }),
      );
      assert.equal(
        packedFromPlaces(addWithDecimalAdjust(score, additionForHundreds(digit))),
        addPacked(packed, { low: 0, middle: digit }),
      );
    }

    const award = (points * 31) % 10_000;

    assert.equal(
      packedFromPlaces(addWithDecimalAdjust(score, additionForPoints(award))),
      addPacked(packed, {
        low: packedFromPoints(award % 100),
        middle: packedFromPoints(Math.floor(award / 100)),
      }),
    );
  }

  // A place may hold ten to fifteen; the next addition continues from it.
  const strange = addWithDecimalAdjust(scoreFromPoints(57_777), additionForTens(9, 109));

  assert.equal(
    packedFromPlaces(strange),
    addPacked(packedFromPoints(57_777), { low: 0x90, middle: 109 }),
  );
  assert.ok(strange.some((place) => place > 9));
});

test('scores order as places, and the extra-life bands are the fifty and hundred thousands', () => {
  assert.ok(isNoScore(NO_SCORE));
  assert.ok(compareScores(scoreFromPoints(12_345), scoreFromPoints(12_346)) < 0);
  assert.equal(compareScores(scoreFromPoints(99_999), scoreFromPoints(99_999)), 0);

  for (const points of [0, 49_999, 50_000, 59_999, 60_000, 99_999, 100_000, 109_999, 110_000]) {
    assert.equal(
      isInExtraLifeBand(scoreFromPoints(points)),
      (points >= 50_000 && points < 60_000) || (points >= 100_000 && points < 110_000),
      String(points),
    );
  }
});
