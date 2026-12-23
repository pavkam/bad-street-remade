import assert from 'node:assert/strict';
import test from 'node:test';
import { FAMILIES } from '../dist/units/families.js';
import { game as createGame } from '../dist/game/game.js';
import { CLASSIC_STREETS } from '../dist/streets/classic-streets.js';
import { firstStreet } from '../dist/streets/street-one.js';
import { scheduleFixture } from './adapters/street-fixture.mjs';

const selected = process.env.BADSTR_TEST_STREET ? Number(process.env.BADSTR_TEST_STREET) : null;

for (const [index, definition] of CLASSIC_STREETS.entries()) {
  const number = index + 1;

  if (selected && number !== selected) {
    continue;
  }

  const entries = definition.checkpoints;

  test(`Street ${number}: authored activation and restart entries`, () => {
    for (const checkpoint of entries.keys()) {
      const game = createGame();

      game.session.active.streetIndex = index;
      game.session.active.checkpoint = checkpoint;
      game.loadStreet();
      assert.equal(game.playfield.encounter.street, definition);
      assert.equal(game.playfield.encounter.firstCheckpoint, checkpoint);
    }
  });

  for (const checkpoint of entries.keys()) {
    for (const scenario of ['ordinary', 'backpressure', 'allocation-results']) {
      test(`Street ${number} checkpoint ${checkpoint}: complete schedule under ${scenario}`, () => {
        const current = scheduleFixture(number, checkpoint, scenario);

        for (let tick = 0; tick < 960 && !current.game.playfield.encounter.state.finished; tick++) {
          current.advance(tick);
        }

        assert.equal(
          current.game.playfield.encounter.state.finished,
          true,
          'The street schedule completes',
        );

        if (scenario === 'backpressure') {
          assert.ok(current.stalled, 'Capacity stalls were exercised');
        }

        assert.equal(current.game.session.active.checkpoint, entries.length - 1);
      });
    }
  }
}

test('native stage progression preserves the shipped variant order and rejects invalid checkpoints', () => {
  const order = [1];
  const game = createGame();

  while (order.length < 14) {
    game.session.active.streetIndex = order.at(-1) - 1;
    game.stagePlay.enterNextStreet();
    order.push(game.session.active.streetIndex + 1);
  }

  assert.deepEqual(order, [1, 2, 3, 4, 5, 11, 6, 12, 7, 9, 8, 13, 10, 14]);
  // The fourteenth street of the list is the last one of the route.
  assert.equal(game.stagePlay.enterNextStreet(), false);
  assert.equal(game.session.active.streetIndex, 13);

  const original = game.playfield;

  for (const [variant, checkpoint] of [
    [0, 0],
    [255, 0],
    [1, 2],
    [2, 2],
    [3, 3],
    [10, 3],
  ]) {
    game.session.active.streetIndex = variant - 1;
    game.session.active.checkpoint = checkpoint;
    assert.throws(() => game.loadStreet(), /Unsupported stage/);
    assert.equal(game.playfield, original);
  }
});

test('a game given its own copy of the families still selects the authored schedule', () => {
  const custom = createGame({ families: [...FAMILIES] });

  custom.session.active.streetIndex = 0;
  custom.loadStreet();
  assert.equal(custom.playfield.encounter.street, firstStreet);
});

test('no shipped street has a mark inside its opening picture', async () => {
  const { PREFILL_COLUMNS } = await import('../dist/geometry.js');
  const { SHIPPED_STREETS: streets } = await import('../dist/streets/shipped-streets.js');

  // The camera opens one screen in: a mark before that has been passed before the player moves, and
  // an arrival there would send the opening enemies home at once.
  for (const [index, definition] of streets.entries()) {
    for (const mark of definition.marks) {
      assert.ok(
        definition.columnAt(mark.percent) > PREFILL_COLUMNS,
        `street ${index + 1}: ${mark.id}`,
      );
    }
  }
});
