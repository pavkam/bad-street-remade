import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../dist/parameters.js';
import { session as createSession } from '../dist/game/session.js';
import { addPacked, packedFromPoints, timeBonusPacked } from './adapters/bcd-score.mjs';

// The score is a plain number. The packed-decimal form adds it as three packed decimal bytes with a decimal
// adjust; that arithmetic is kept in tests/adapters/bcd-score.mjs and these tests prove that the
// plain number gives the same results, for every score and every award.

const SCORES = 1_000_000;
const options = { rules: GameParameters.session, streetIndex: 0, onExtraLife() {} };
const scorer = createSession(options).active;

/** The score after an award of points, by the player's own rule. */
function addPoints(points, award) {
  scorer.score = points;
  scorer.addPoints(award);

  return scorer.score;
}

const AWARDS = [0, 1, 5, 9, 10, 50, 99, 100, 300, 500, 999, 1000, 2500, 5000, 9999];

test('every score plus every award is the packed-decimal sum', () => {
  for (let points = 0; points < SCORES; points++) {
    const packed = packedFromPoints(points);

    for (const award of AWARDS) {
      assert.equal(
        packedFromPoints(addPoints(points, award)),
        addPacked(packed, {
          low: packedFromPoints(award % 100),
          middle: packedFromPoints(Math.floor(award / 100)),
        }),
        `score ${points} award ${award}`,
      );
    }
  }
});

test('every award below 10,000 adds as the packed-decimal form for scores spread over the whole range', () => {
  for (let award = 0; award < 10_000; award++) {
    for (let points = award % 7; points < SCORES; points += 997) {
      assert.equal(
        packedFromPoints(addPoints(points, award)),
        addPacked(packedFromPoints(points), {
          low: packedFromPoints(award % 100),
          middle: packedFromPoints(Math.floor(award / 100)),
        }),
        `score ${points} award ${award}`,
      );
    }
  }
});

const session = createSession(options);

const { award } = session;

/** The game's time bonus for a score, lives and seconds, through the real rule. */
function timeBonusOf({ barDrawn, score, lives, seconds }) {
  const { active } = session;

  active.score = score;
  active.lives = lives;
  // Without a bar is a state of the recordings that no game pays a bonus in: the lives bar is not
  // drawn, so the count does not hear of a life and the ten rounds always complete.
  session.award = barDrawn
    ? award
    : (points) => {
        award(points);

        return false;
      };

  session.awardTimeBonus(seconds);

  return { points: active.score, lives: active.lives };
}

const SECONDS = [0, 1, 7, 9, 10, 45, 99, 100, 123, 300, 999];

function assertSameBonus(input) {
  const expected = timeBonusPacked({ ...input, score: packedFromPoints(input.score) });
  const game = timeBonusOf(input);

  assert.equal(packedFromPoints(game.points), expected.packed, JSON.stringify(input));
  assert.equal(game.lives, expected.lives, JSON.stringify(input));
}

test('the time bonus is the packed-decimal one for every score (lives and seconds in turn)', () => {
  for (let points = 0; points < SCORES; points++) {
    for (const barDrawn of [false, true]) {
      const lives = (points + Number(barDrawn)) % 6;
      const seconds = SECONDS[(points + 3 * Number(barDrawn)) % SECONDS.length];

      assertSameBonus({ barDrawn, score: points, lives, seconds });
    }
  }
});

test('the time bonus is the packed-decimal one for every score near the extra-life bands, whatever the lives and seconds', () => {
  const bands = [
    [49_000, 50_100],
    [59_000, 60_100],
    [99_000, 100_100],
    [109_000, 110_100],
  ];

  for (const [from, to] of bands) {
    for (let points = from; points < to; points++) {
      for (const barDrawn of [false, true]) {
        for (let lives = 0; lives <= 5; lives++) {
          for (const seconds of SECONDS) {
            assertSameBonus({ barDrawn, score: points, lives, seconds });
          }
        }
      }
    }
  }
});

test('a six-digit score wraps past 999,999', () => {
  assert.equal(addPoints(999_998, 1), 999_999);
  assert.equal(addPoints(999_999, 1), 0);
});

/** Whether a player who comes to this score earns a life. */
function earnsLife(points) {
  Object.assign(session.active, { score: points, lives: 1 });

  return award(0) && session.active.lives === 2;
}

test('the extra-life bands are the fifty and hundred thousands', () => {
  for (const points of [0, 49_999, 50_000, 59_999, 60_000, 99_999, 100_000, 109_999, 110_000]) {
    assert.equal(
      earnsLife(points),
      (points >= 50_000 && points < 60_000) || (points >= 100_000 && points < 110_000),
      String(points),
    );
  }
});
