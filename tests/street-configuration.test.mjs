import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';
import { street } from '../dist/streets/engine/index.js';

test('street lookup returns the authored definitions with their reach and momentum', () => {
  const game = createGame();

  assert.equal('stages' in game, false);

  for (const [index, definition] of SHIPPED_STREETS.entries()) {
    game.startSession(game.newGame(index));
    assert.equal(game.street, definition);
  }

  // The enemies' reach in world units, and the fast momentum from the sixth street of the list on.
  assert.deepEqual(
    SHIPPED_STREETS.map((definition) => [definition.enemyReach, definition.fastMomentum ?? false]),
    [54, 60, 60, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64].map((reach, index) => [reach, index >= 5]),
  );

  for (const index of [-1, 14, 255, NaN]) {
    assert.throws(() => game.newGame(index), RangeError);
  }
});

// Each street's seconds from its opening and from its two restart points, by its place in the list.
const secondsFrom = {
  1: [320, 260, 190],
  2: [300, 240, 170],
  3: [300, 240, 170],
  4: [300, 240, 170],
  5: [300, 240, 170],
  6: [240, 190, 140],
  7: [260, 210, 150],
  8: [280, 225, 160],
  9: [300, 240, 170],
  10: [300, 240, 170],
  11: [300, 240, 170],
  12: [300, 240, 170],
  13: [300, 240, 170],
  14: [320, 260, 190],
};
// The street that follows each one on the route. Fourteen, the Plaza, is the last.
const successors = {
  1: 2,
  2: 3,
  3: 4,
  4: 5,
  5: 11,
  11: 6,
  6: 12,
  12: 7,
  7: 9,
  9: 8,
  8: 13,
  13: 10,
  10: 14,
};

test('a street refuses a time limit the clock cannot count or the panel cannot show', () => {
  const withLimit = (timeLimitSeconds) => () => street({ ...SHIPPED_STREETS[0], timeLimitSeconds });

  for (const limit of [131, 195, 190, 999]) {
    assert.doesNotThrow(withLimit(limit), String(limit));
  }

  // Its last restart point takes 130 seconds off: nothing would be left to play in.
  assert.throws(withLimit(130), /leaves nothing of its 130/);
  assert.doesNotThrow(() =>
    street({
      ...SHIPPED_STREETS[0],
      timeLimitSeconds: 1,
      checkpoints: [SHIPPED_STREETS[0].checkpoints[0]],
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

test('a street of 195 seconds counts, takes its restart penalty and pays its bonus from whole seconds', () => {
  const [first] = SHIPPED_STREETS;
  const streets = [street({ ...first, timeLimitSeconds: 195 })];
  const { checkpoints } = first;

  assert.equal(checkpoints[1].timePenaltySeconds, 60);

  for (const [checkpoint, seconds] of [
    [0, 195],
    [1, 135],
  ]) {
    const game = createGame({ streets });

    Object.assign(game.session.active, { streetIndex: 0, checkpoint });
    startClock(game);

    assert.equal(game.session.secondsRemaining, seconds);

    const plain = createGame();

    plain.session.awardTimeBonus(seconds);
    game.session.awardTimeBonus(game.session.secondsRemaining);

    assert.notEqual(game.session.active.score, 0);
    assert.equal(game.session.active.score, plain.session.active.score, String(seconds));
  }
});

test('street timers apply each checkpoint penalty and progression rolls the display to 10', () => {
  for (const [id, allowances] of Object.entries(secondsFrom)) {
    const variant = Number(id);

    for (const [checkpoint, seconds] of allowances.entries()) {
      const game = createGame();

      Object.assign(game.session.active, { streetIndex: variant - 1, checkpoint, stageNumber: 9 });

      startClock(game);

      assert.equal(game.session.secondsRemaining, seconds);
      const successor = successors[variant];

      // The last street has no successor: the record stays where it is.
      assert.equal(game.stagePlay.enterNextStreet(), successor !== undefined);
      assert.equal(game.session.active.streetIndex, (successor ?? variant) - 1);
      assert.equal(game.session.active.stageNumber, successor === undefined ? 9 : 10);
    }

    // A restart point the street does not have is an error, not another street's penalty.
    const game = createGame();

    Object.assign(game.session.active, {
      streetIndex: variant - 1,
      checkpoint: allowances.length,
    });
    assert.throws(() => startClock(game), RangeError);
  }
});

test('a street factory returns independent methods with no route metadata', () => {
  const definition = street({ ...SHIPPED_STREETS[0], timeLimitSeconds: 200 });
  const { columnAt, percentOf, restartAt, secondsFrom } = definition;

  assert.equal(Object.getPrototypeOf(definition), Object.prototype);
  assert.equal('id' in definition, false);
  assert.equal('nextId' in definition, false);
  assert.equal(columnAt(100), definition.columns);
  assert.equal(percentOf(definition.marks[0].id), definition.marks[0].percent);
  assert.equal(restartAt(1).opens, definition.checkpoints[1]);
  assert.equal(secondsFrom(1), 140);
  assert.equal(SHIPPED_STREETS[0].secondsFrom(1), 260);
});

test('street authoring rejects invalid checkpoints and ambiguous marks', () => {
  const first = SHIPPED_STREETS[0];
  const mark = first.marks[0];

  assert.throws(() => street({ ...first, checkpoints: [] }), /opening checkpoint/);
  assert.throws(() => street({ ...first, checkpoints: [{}] }), /checkpoint.play/);
  assert.throws(() => street({ ...first, marks: [mark, mark] }), /unique/);
  assert.throws(() => street({ ...first, marks: [{ ...mark, percent: 101 }] }), RangeError);
});

test('custom lists can reorder and repeat the same street without sharing encounter state', () => {
  const [first, second] = SHIPPED_STREETS;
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
    streets: SHIPPED_STREETS.slice(0, 2),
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
  assert.equal(game.lobby.furthestStage, 1);
});
