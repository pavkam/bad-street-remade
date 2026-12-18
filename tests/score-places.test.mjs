import { turnOfOrdinal } from './adapters/session-probe.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../dist/parameters.js';
import { OnePlayerSession } from '../dist/session/one-player-session.js';
import { Player } from '../dist/session/player.js';
import { addPacked, packedFromPoints, timeBonusPacked } from './adapters/bcd-score.mjs';

// The score is a plain number. The packed-decimal form adds it as three packed decimal bytes with a decimal
// adjust; that arithmetic is kept in tests/adapters/bcd-score.mjs and these tests prove that the
// plain number gives the same results, for every score and every award, except in the one corner
// that the lead and Alex approved to change (task #734, 2026-12-16; departures, below).

// The corner (task #734, approved 2026-12-16): the packed-decimal form hands player two's tens addition the tile
// index of the cell left of the lives bar (109), adding 7,300 points; the game adds 5,000 for both players.
/** Player, lives and score before, seconds left, the packed-decimal final score, the game's. */
export const departures = [
  { player: 2, lives: 2, score: 49_999, seconds: 1, bcd: 57_304, now: 55_004, finalLives: 5 },
  { player: 2, lives: 4, score: 99_999, seconds: 1, bcd: 107_304, now: 105_004, finalLives: 5 },
  { player: 2, lives: 0, score: 100_000, seconds: 0, bcd: 114_600, now: 110_000, finalLives: 4 },
];

const SCORES = 1_000_000;
const scorer = new Player({ lives: 5, streetId: 1, stageNumber: 1 });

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

const session = new OnePlayerSession({
  rules: GameParameters.session,
  streetId: 1,
  onExtraLife() {},
});

const { award } = session;

/** The game's time bonus for a player with a score, lives and seconds, through the real rule. */
function timeBonusOf({ player, score, lives, seconds }) {
  session.turn = turnOfOrdinal(player);
  const { active } = session;

  active.score = score;
  active.lives = lives;
  // Player 0 is nobody's turn, a state of the recordings that no game pays a bonus in: the lives bar is
  // not drawn, so the count does not hear of a life and the ten rounds always complete.
  session.award =
    player === 0
      ? (points) => {
          award.call(session, points);

          return false;
        }
      : award;
  session.awardTimeBonus(seconds);

  return { points: active.score, lives: active.lives };
}

const SECONDS = [0, 1, 7, 9, 10, 45, 99, 100, 123, 300, 999];

test('the time bonus is the packed-decimal one for every score (every player, lives and seconds in turn)', () => {
  let corners = 0;

  for (let points = 0; points < SCORES; points++) {
    for (const player of [0, 1, 2]) {
      const lives = (points + player) % 6;
      const seconds = SECONDS[(points + 3 * player) % SECONDS.length];
      const input = { player, score: points, lives, seconds };
      const bcdResult = timeBonusPacked({ ...input, score: packedFromPoints(points) });
      const game = timeBonusOf(input);

      if (bcdResult.corner) {
        // Player two's corner: the game gives what the packed-decimal form gives player one.
        const same = timeBonusPacked({ ...input, player: 1, score: packedFromPoints(points) });

        corners++;
        assert.equal(game.lives, same.lives, `corner lives ${JSON.stringify(input)}`);
        assert.equal(packedFromPoints(game.points), same.packed, `corner ${JSON.stringify(input)}`);
      } else {
        assert.equal(game.lives, bcdResult.lives, JSON.stringify(input));
        assert.equal(packedFromPoints(game.points), bcdResult.packed, JSON.stringify(input));
      }
    }
  }

  assert.ok(corners > 0, 'the corner is reached');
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
      for (const player of [0, 1, 2]) {
        for (let lives = 0; lives <= 5; lives++) {
          for (const seconds of SECONDS) {
            const input = { player, score: points, lives, seconds };
            const bcdResult = timeBonusPacked({ ...input, score: packedFromPoints(points) });
            const expected = bcdResult.corner
              ? timeBonusPacked({ ...input, player: 1, score: packedFromPoints(points) })
              : bcdResult;
            const game = timeBonusOf(input);

            assert.equal(packedFromPoints(game.points), expected.packed, JSON.stringify(input));
            assert.equal(game.lives, expected.lives, JSON.stringify(input));
          }
        }
      }
    }
  }
});

test('the approved departures are the packed-decimal values for player two and what player one gets', () => {
  for (const { player, lives, score, seconds, bcd, now, finalLives } of departures) {
    const input = { player, score, lives, seconds };
    const bcdResult = timeBonusPacked({ ...input, score: packedFromPoints(score) });
    const playerOne = timeBonusPacked({ ...input, player: 1, score: packedFromPoints(score) });

    assert.ok(bcdResult.corner);
    assert.equal(bcdResult.packed, packedFromPoints(bcd), 'the packed-decimal sum');
    assert.equal(playerOne.packed, packedFromPoints(now), 'player one in packed decimal');
    assert.deepEqual(timeBonusOf(input), { points: now, lives: finalLives });
  }
});

test('a score has six decimal places, wraps past 999,999 and is none when zero', () => {
  assert.equal(Player.scorePlaces, 6);
  assert.equal(addPoints(999_999, 1), 0);
});

/** Whether a player who comes to this score earns a life. */
function earnsLife(points) {
  Object.assign(session.active, { score: points, lives: 1 });

  return award.call(session, 0) && session.active.lives === 2;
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
