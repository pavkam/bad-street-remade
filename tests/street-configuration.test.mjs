import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { TEN_STREETS } from './adapters/ten-streets.mjs';
import { scoreOf } from './adapters/session-probe.mjs';
import { Street, streetById } from '../dist/streets/engine/index.js';

test('street lookup returns the authored definitions with their reach and momentum', () => {
  const game = createGame();

  assert.equal('stages' in game, false);

  for (const definition of TEN_STREETS) {
    assert.equal(streetById(TEN_STREETS, definition.id), definition);
  }

  // The enemies' reach in world units, and the fast momentum from the sixth street on.
  assert.deepEqual(
    TEN_STREETS.map((definition) => [definition.enemyReach, definition.fastMomentum ?? false]),
    [54, 60, 60, 64, 64, 64, 64, 64, 64, 64].map((reach, index) => [reach, index >= 5]),
  );

  for (const variant of [0, -1, 11, 255, NaN]) {
    assert.throws(() => streetById(TEN_STREETS, variant), /Unknown street/);
  }
});

// Each street's time limit and the street that follows it, by id.
const timeLimits = {
  1: 160,
  2: 150,
  3: 150,
  4: 150,
  5: 150,
  6: 120,
  7: 130,
  8: 140,
  9: 150,
  10: 150,
};
const successors = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 7, 7: 9, 8: 10, 9: 8, 10: 6 };

test('a street refuses a time limit the clock cannot count or the panel cannot show', () => {
  const withLimit = (timeLimitSeconds) => () => new Street({ ...TEN_STREETS[0], timeLimitSeconds });

  for (const limit of [31, 95, 90, 999]) {
    assert.doesNotThrow(withLimit(limit), String(limit));
  }

  // Its last restart point takes 30 seconds off: nothing would be left to play in.
  assert.throws(withLimit(30), /leaves nothing of its 30/);
  assert.doesNotThrow(
    () =>
      new Street({
        ...TEN_STREETS[0],
        timeLimitSeconds: 1,
        checkpoints: [TEN_STREETS[0].checkpoints[0]],
      }),
  );

  for (const limit of [0, -10, 90.5, 1000, Number.NaN]) {
    assert.throws(withLimit(limit), RangeError, String(limit));
  }
});

/** The clock as a stage starts it: the active player's street and restart point. */
function startClock({ session, street }) {
  session.startClock(street.secondsFrom(session.active.checkpoint));
}

test('a street of 95 seconds counts, takes its restart penalty and pays its bonus from whole seconds', () => {
  const [first] = TEN_STREETS;
  const streets = [new Street({ ...first, timeLimitSeconds: 95 })];
  const { checkpoints } = first;

  assert.equal(checkpoints[1].timePenaltySeconds, 30);

  for (const [checkpoint, seconds] of [
    [0, 95],
    [1, 65],
  ]) {
    const game = createGame({ streets });

    Object.assign(game.session.active, { streetId: first.id, checkpoint });
    startClock(game);

    assert.equal(game.session.secondsRemaining, seconds);

    const plain = createGame();

    plain.session.awardTimeBonus(seconds);
    game.session.awardTimeBonus(game.session.secondsRemaining);

    assert.notDeepEqual(scoreOf(game.session.active), scoreOf(createGame().session.active));
    assert.deepEqual(scoreOf(game.session.active), scoreOf(plain.session.active), String(seconds));
  }
});

test('street timers apply each checkpoint penalty and progression rolls the display to 10', () => {
  for (const [id, seconds] of Object.entries(timeLimits)) {
    const variant = Number(id);

    assert.equal(streetById(TEN_STREETS, variant).timeLimitSeconds, seconds);

    const restartPoints = streetById(TEN_STREETS, variant).checkpoints;

    // The restart points take 0, 30 and 40 seconds off, in order.
    assert.deepEqual(
      restartPoints.map(({ timePenaltySeconds }) => timePenaltySeconds ?? 0),
      [0, 30, 40].slice(0, restartPoints.length),
    );

    for (const [checkpoint, { timePenaltySeconds: penalty = 0 }] of restartPoints.entries()) {
      const game = createGame();

      Object.assign(game.session.active, { streetId: variant, checkpoint, stageNumber: 9 });

      startClock(game);

      assert.equal(game.session.secondsRemaining, seconds - penalty);
      game.stagePlay.enterNextStreet();
      assert.equal(game.session.active.streetId, successors[variant]);
      assert.equal(game.session.active.stageNumber, 10);
    }

    // A restart point the street does not have is an error, not another street's penalty; street 6
    // alone is entered at a third one, after street 5 or 10 (tests/clear-delay-death.test.mjs).
    const game = createGame();

    Object.assign(game.session.active, { streetId: variant, checkpoint: restartPoints.length });

    if (variant === 6) {
      startClock(game);
      assert.equal(game.session.secondsRemaining, seconds - 40);
    } else {
      assert.throws(() => startClock(game), RangeError);
    }
  }
});
