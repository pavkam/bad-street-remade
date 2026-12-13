import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameComponents } from '../dist/game/components.js';
import { GameComponents as OriginalActorComponents } from './native-fixture.mjs';

test('changing the command cancels a fresh counted action at the next complete record', () => {
  const game = new OriginalActorComponents();
  const continuation = {
    kind: 'frame',
    frame: 7,
    duration: 2,
    verticalDisplacement: 0,
    next: null,
  };
  const target = { kind: 'frame', frame: 8, duration: 1, verticalDisplacement: 0, next: null };
  const loop = { kind: 'countedBranchWhileCommandEqual', count: 3, target, next: continuation };
  const actor = game.entities.items[0];

  actor.previousCommand = 0;
  actor.scriptFlags = 0;
  const services = new Proxy(
    { readCommand: () => 16 },
    {
      get: (object, key) =>
        object[key] ??
        (() => {
          throw Error(`Unexpected service ${String(key)}`);
        }),
    },
  );
  const result = game.actionScripts.interpretEntityActions(0, loop, services);

  assert.equal(result.removed, false);
  assert.equal(result.cursor, null);
  assert.equal(actor.frameSelector, 7);
  assert.equal(actor.frameDuration, 2);
  assert.equal(actor.scriptFlags, 0);
});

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
