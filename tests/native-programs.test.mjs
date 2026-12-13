import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameComponents } from '../dist/game/components.js';

test('capacity and auxiliary searches inspect only their owned actor and column records', () => {
  const game = new GameComponents();

  for (const actor of game.entities.items) {
    actor.role = 0;
    actor.assetVariant = 0;
  }

  assert.equal(game.entities.checkSpawnCapacityAndFindSlot().available, false);

  for (const column of game.background.columns) {
    column.status = 0;
  }

  assert.deepEqual(game.entities.findFreeAuxiliarySlotDescending(255), { found: false });
});

test('actor and background allocation select the highest free slot at or below their starting point', () => {
  const game = new GameComponents();

  for (const actor of game.entities.items) {
    actor.role = 0;
  }

  for (const slot of [0, 2, 4]) {
    game.entities.items[slot].role = 255;
    assert.deepEqual(game.entities.findFreeEntitySlot(), { found: true, slot, status: 255 });
  }

  for (const column of game.background.columns) {
    column.status = 0;
  }

  for (const slot of [0, 2, 5]) {
    game.background.columns[slot].status = 255;
  }

  for (const [start, slot] of [
    [0, 0],
    [1, 0],
    [2, 2],
    [4, 2],
    [5, 5],
    [6, 5],
  ]) {
    assert.deepEqual(game.entities.findFreeAuxiliarySlotDescending(start), {
      found: true,
      slot,
      status: 255,
    });
  }
});

test('every sixteenth pass expires opponents and exempts the player, free slots and disabled timers', () => {
  const { entities } = new GameComponents();

  entities.playerEntitySlot = 1;
  entities.timeoutPrescaler = 16;
  const initial = [1, 1, 255, 1, 2];

  for (const [slot, actor] of entities.items.entries()) {
    actor.role = slot === 3 ? 255 : 0;
    actor.timeout = initial[slot];
  }

  for (let tick = 0; tick < 15; tick++) {
    entities.advanceEntityTimeouts();
  }

  assert.deepEqual(
    entities.items.map((actor) => actor.timeout),
    initial,
  );
  entities.advanceEntityTimeouts();
  assert.deepEqual(
    entities.items.map((actor) => actor.timeout),
    [0, 1, 255, 1, 1],
  );
  assert.deepEqual(
    entities.items.map((actor) => actor.timeoutTrigger),
    [1, 0, 0, 0, 0],
  );

  for (let tick = 0; tick < 16; tick++) {
    entities.advanceEntityTimeouts();
  }

  assert.deepEqual(
    entities.items.map((actor) => actor.timeout),
    [255, 1, 255, 1, 0],
  );
  assert.deepEqual(
    entities.items.map((actor) => actor.timeoutTrigger),
    [1, 0, 0, 0, 1],
  );
});
