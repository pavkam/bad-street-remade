import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { TEN_STREETS } from './adapters/ten-streets.mjs';
import { scoreOf } from './adapters/session-probe.mjs';
import { street } from '../dist/streets/engine/index.js';

test('street lookup returns the authored definitions with their reach and momentum', () => {
  const game = createGame();

  assert.equal('stages' in game, false);

  for (const [index, definition] of TEN_STREETS.entries()) {
    game.startSession(game.newGame(index));
    assert.equal(game.street, definition);
  }

  // The enemies' reach in world units, and the fast momentum from the sixth street on.
  assert.deepEqual(
    TEN_STREETS.map((definition) => [definition.enemyReach, definition.fastMomentum ?? false]),
    [54, 60, 60, 64, 64, 64, 64, 64, 64, 64].map((reach, index) => [reach, index >= 5]),
  );

  for (const index of [-1, 14, 255, NaN]) {
    assert.throws(() => game.newGame(index), RangeError);
  }
});

// Each street's time limit and the street that follows it, by displayed street number.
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
// Streets 11 to 14 (Bank Row, the Strip, Bingo Avenue and the Plaza) come between the ten.
const successors = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 11, 6: 12, 7: 9, 8: 13, 9: 8, 10: 14 };

test('a street refuses a time limit the clock cannot count or the panel cannot show', () => {
  const withLimit = (timeLimitSeconds) => () => street({ ...TEN_STREETS[0], timeLimitSeconds });

  for (const limit of [31, 95, 90, 999]) {
    assert.doesNotThrow(withLimit(limit), String(limit));
  }

  // Its last restart point takes 30 seconds off: nothing would be left to play in.
  assert.throws(withLimit(30), /leaves nothing of its 30/);
  assert.doesNotThrow(() =>
    street({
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
  const streets = [street({ ...first, timeLimitSeconds: 95 })];
  const { checkpoints } = first;

  assert.equal(checkpoints[1].timePenaltySeconds, 30);

  for (const [checkpoint, seconds] of [
    [0, 95],
    [1, 65],
  ]) {
    const game = createGame({ streets });

    Object.assign(game.session.active, { streetIndex: 0, checkpoint });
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

    assert.equal(TEN_STREETS[variant - 1].timeLimitSeconds, seconds);

    const restartPoints = TEN_STREETS[variant - 1].checkpoints;

    // The restart points take 0, 30 and 40 seconds off, in order.
    assert.deepEqual(
      restartPoints.map(({ timePenaltySeconds }) => timePenaltySeconds ?? 0),
      [0, 30, 40].slice(0, restartPoints.length),
    );

    for (const [checkpoint, { timePenaltySeconds: penalty = 0 }] of restartPoints.entries()) {
      const game = createGame();

      Object.assign(game.session.active, { streetIndex: variant - 1, checkpoint, stageNumber: 9 });

      startClock(game);

      assert.equal(game.session.secondsRemaining, seconds - penalty);
      const successor = successors[variant];

      // The last street has no successor: the record stays where it is.
      assert.equal(game.stagePlay.enterNextStreet(), successor !== undefined);
      assert.equal(game.session.active.streetIndex, (successor ?? variant) - 1);
      assert.equal(game.session.active.stageNumber, successor === undefined ? 9 : 10);
    }

    // A restart point the street does not have is an error, not another street's penalty; street 6
    // alone is entered at a third one, after street 5 or 10 (tests/clear-delay-death.test.mjs).
    const game = createGame();

    Object.assign(game.session.active, {
      streetIndex: variant - 1,
      checkpoint: restartPoints.length,
    });

    if (variant === 6) {
      startClock(game);
      assert.equal(game.session.secondsRemaining, seconds - 40);
    } else {
      assert.throws(() => startClock(game), RangeError);
    }
  }
});

test('a street factory returns independent methods with no route metadata', () => {
  const definition = street({ ...TEN_STREETS[0], timeLimitSeconds: 100 });
  const { columnAt, percentOf, restartAt, secondsFrom } = definition;

  assert.equal(Object.getPrototypeOf(definition), Object.prototype);
  assert.equal('id' in definition, false);
  assert.equal('nextId' in definition, false);
  assert.equal(columnAt(100), definition.columns);
  assert.equal(percentOf(definition.marks[0].id), definition.marks[0].percent);
  assert.equal(restartAt(1).opens, definition.checkpoints[1]);
  assert.equal(secondsFrom(1), 70);
  assert.equal(TEN_STREETS[0].secondsFrom(1), 130);
});

test('street authoring rejects invalid checkpoints and ambiguous marks', () => {
  const first = TEN_STREETS[0];
  const mark = first.marks[0];

  assert.throws(() => street({ ...first, checkpoints: [] }), /opening checkpoint/);
  assert.throws(() => street({ ...first, checkpoints: [{}] }), /checkpoint.play/);
  assert.throws(() => street({ ...first, marks: [mark, mark] }), /unique/);
  assert.throws(() => street({ ...first, marks: [{ ...mark, percent: 101 }] }), RangeError);
});

test('custom lists can reorder and repeat the same street without sharing encounter state', () => {
  const [first, second] = TEN_STREETS;
  const game = createGame({ streets: [second, first, second] });

  game.startSession(game.newGame());
  assert.equal(game.street, second);
  game.loadStreet();
  const original = game.playfield.encounter.state;

  original.scrollGate = 'background-held';

  game.stagePlay.enterNextStreet();
  assert.equal(game.street, first);
  game.stagePlay.enterNextStreet();
  assert.equal(game.street, second);
  assert.equal(game.session.active.streetIndex, 2);
  game.loadStreet();
  assert.notEqual(game.playfield.encounter.state, original);
  assert.equal(game.playfield.encounter.state.scrollGate, 'scrolling');
  game.stagePlay.enterNextStreet();
  assert.equal(game.session.active.streetIndex, 0);
  assert.equal(game.session.active.stageNumber, 4);
});

test('the game checks a route only at completion and rejects an invalid result before changing progress', () => {
  const calls = [];
  const game = createGame({
    streets: TEN_STREETS.slice(0, 2),
    nextStreetIndex(index) {
      calls.push(index);

      return 2;
    },
  });

  game.startSession(game.newGame(1));
  assert.deepEqual(calls, []);
  assert.throws(() => game.stagePlay.enterNextStreet(), /nextStreetIndex/);
  assert.deepEqual(calls, [1]);
  assert.equal(game.session.active.streetIndex, 1);
  assert.equal(game.session.active.stageNumber, 2);
  assert.equal(game.lobby.furthestStreetIndex, 1);
});
