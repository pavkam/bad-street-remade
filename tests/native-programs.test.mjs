import { recordedEntity, setRecorded } from './adapters/recorded/recorded-entity.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { GameComponents } from '../dist/game/components.js';
import { ArtworkVariant } from '../dist/game/entities/artwork-rules.js';

test('a full actor pool has no spawn capacity', () => {
  const game = new GameComponents();

  for (const actor of game.entities.items) {
    actor.role = EntityKind.Player;
    actor.artwork = ArtworkVariant.TallLeft;
  }

  assert.equal(game.entities.checkSpawnCapacityAndFindSlot().available, false);
});

test('actor allocation selects the highest free slot', () => {
  const game = new GameComponents();

  for (const actor of game.entities.items) {
    actor.role = EntityKind.Player;
  }

  for (const slot of [0, 2, 4]) {
    game.entities.items[slot].role = undefined;
    assert.deepEqual(game.entities.findFreeEntitySlot(), { found: true, slot });
  }
});

test('every sixteenth pass expires opponents and exempts the player, free slots and disabled timers', () => {
  const { entities } = new GameComponents();

  entities.playerEntitySlot = 1;
  entities.timeoutPrescaler = 16;
  const initial = [1, 1, 255, 1, 2];

  for (const [slot, actor] of entities.items.entries()) {
    actor.role = slot === 3 ? undefined : EntityKind.Player;
    setRecorded(actor, 'timeout', initial[slot]);
  }

  for (let tick = 0; tick < 15; tick++) {
    entities.advanceEntityTimeouts();
  }

  assert.deepEqual(
    entities.items.map((actor) => recordedEntity(actor).timeout),
    initial,
  );
  entities.advanceEntityTimeouts();
  assert.deepEqual(
    entities.items.map((actor) => recordedEntity(actor).timeout),
    [0, 1, 255, 1, 1],
  );
  assert.deepEqual(
    entities.items.map((actor) => recordedEntity(actor).timeoutTrigger),
    [1, 0, 0, 0, 0],
  );

  for (let tick = 0; tick < 16; tick++) {
    entities.advanceEntityTimeouts();
  }

  assert.deepEqual(
    entities.items.map((actor) => recordedEntity(actor).timeout),
    [255, 1, 255, 1, 0],
  );
  assert.deepEqual(
    entities.items.map((actor) => recordedEntity(actor).timeoutTrigger),
    [1, 0, 0, 0, 1],
  );
});
