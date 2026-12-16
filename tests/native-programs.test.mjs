import { recordedEntity, setRecorded } from './adapters/recorded/recorded-entity.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { GameComponents } from '../dist/game/components.js';
import { ActorSize, standingOf } from '../dist/game/playfield/actor-size.js';

test('a full actor pool has no spawn capacity', () => {
  const game = new GameComponents();

  for (const actor of game.slots.items) {
    actor.role = ActorKind.Player;
    actor.standing = standingOf(ActorSize.Tall, 0);
  }

  assert.equal(game.slots.lowestFreeWithRoom(), undefined);
});

test('actor allocation selects the highest free slot', () => {
  const game = new GameComponents();

  for (const actor of game.slots.items) {
    actor.role = ActorKind.Player;
  }

  for (const slot of [0, 2, 4]) {
    game.slots.items[slot].role = undefined;
    assert.equal(game.slots.highestFree(), game.slots.at(slot));
  }
});

test('every sixteenth pass expires opponents and exempts the player, free slots and disabled timers', () => {
  const { slots } = new GameComponents();

  slots.timeoutPrescaler = 16;
  const initial = [1, 1, 255, 1, 2];

  for (const [slot, actor] of slots.items.entries()) {
    actor.role = slot === 3 ? undefined : ActorKind.Player;
    setRecorded(actor, 'timeout', initial[slot]);
  }

  for (let tick = 0; tick < 15; tick++) {
    slots.advanceTimeouts();
  }

  assert.deepEqual(
    slots.items.map((actor) => recordedEntity(actor).timeout),
    initial,
  );
  slots.advanceTimeouts();
  assert.deepEqual(
    slots.items.map((actor) => recordedEntity(actor).timeout),
    [1, 0, 255, 1, 1],
  );
  assert.deepEqual(
    slots.items.map((actor) => recordedEntity(actor).timeoutTrigger),
    [0, 1, 0, 0, 0],
  );

  for (let tick = 0; tick < 16; tick++) {
    slots.advanceTimeouts();
  }

  assert.deepEqual(
    slots.items.map((actor) => recordedEntity(actor).timeout),
    [1, 255, 255, 1, 0],
  );
  assert.deepEqual(
    slots.items.map((actor) => recordedEntity(actor).timeoutTrigger),
    [0, 1, 0, 0, 1],
  );
});
