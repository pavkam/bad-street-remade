// One gorilla's signal reaches every flying arm (the original holds one flag): while any gorilla has
// the bypass on, no arm in play gives way to a changed command of its linked actor.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';

test('a gorilla that bypasses the linked command does it for the arms of the other gorilla too', () => {
  const { game } = actorFixture(SpawnPreset.Gorilla);

  // Roles only: the arms and the second gorilla need no artwork for what is asked of them here.
  for (const [slot, role] of [
    [2, EntityKind.GorillaAttack],
    [3, EntityKind.Gorilla],
    [4, EntityKind.GorillaAttack],
  ]) {
    game.entities.slot(slot).role = role;
  }

  const [firstGorilla, firstArm, secondGorilla, secondArm] = [1, 2, 3, 4].map((slot) =>
    game.actors.create(slot),
  );

  // Each arm was linked to an action its linked actor is no longer doing.
  for (const arm of [firstArm, secondArm]) {
    arm.control.linkedIdentity = { kind: 'intent', name: 'swing' };
  }

  assert.equal(firstArm.compareLinkedCommandUnlessBypassed(), false);
  assert.equal(secondArm.compareLinkedCommandUnlessBypassed(), false);

  secondGorilla.enableLinkedCommandBypass();
  assert.equal(firstArm.compareLinkedCommandUnlessBypassed(), true);
  assert.equal(secondArm.compareLinkedCommandUnlessBypassed(), true);

  firstGorilla.disableLinkedCommandBypass();
  assert.equal(firstArm.compareLinkedCommandUnlessBypassed(), false);
  assert.equal(secondArm.compareLinkedCommandUnlessBypassed(), false);
});
