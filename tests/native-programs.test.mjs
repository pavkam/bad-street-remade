import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UnitKind } from '../dist/units/kinds.js';
import { game as createGame } from '../dist/game/game.js';
import { standingOf, UnitSize } from '../dist/units/unit-size.js';

test('a full actor pool has no spawn capacity', () => {
  const game = createGame();

  for (const actor of game.slots.items) {
    actor.role = UnitKind.Player;
    actor.standing = standingOf(UnitSize.Tall, 0);
  }

  assert.equal(game.slots.lowestFreeWithRoom(), undefined);
});

test('actor allocation selects the highest free slot', () => {
  const game = createGame();

  for (const actor of game.slots.items) {
    actor.role = UnitKind.Player;
  }

  for (const slot of [0, 2, 4]) {
    game.slots.items[slot].role = undefined;
    assert.equal(game.slots.highestFree(), game.slots.at(slot));
  }
});

test('every sixteenth pass expires opponents and exempts the player, free slots and disabled timers', () => {
  const { slots } = createGame();

  slots.timeoutPrescaler = 16;
  // undefined: a timer that is disabled.
  const initial = [1, 1, undefined, 1, 2];

  for (const [slot, actor] of slots.items.entries()) {
    actor.role = slot === 3 ? undefined : UnitKind.Player;
    actor.timeout.stepsLeft = initial[slot];
  }

  for (let tick = 0; tick < 15; tick++) {
    slots.advanceTimeouts();
  }

  assert.deepEqual(
    slots.items.map((actor) => actor.timeout.stepsLeft),
    initial,
  );
  slots.advanceTimeouts();
  assert.deepEqual(
    slots.items.map((actor) => actor.timeout.stepsLeft),
    [1, 0, undefined, 1, 1],
  );
  assert.deepEqual(
    slots.items.map((actor) => actor.timeout.passed),
    [false, true, false, false, false],
  );

  for (let tick = 0; tick < 16; tick++) {
    slots.advanceTimeouts();
  }

  assert.deepEqual(
    slots.items.map((actor) => actor.timeout.stepsLeft),
    [1, undefined, undefined, 1, 0],
  );
  assert.deepEqual(
    slots.items.map((actor) => actor.timeout.passed),
    [false, true, false, false, true],
  );
});
