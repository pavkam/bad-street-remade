// One gorilla's signal reaches every flying arm (the original holds one flag): while any gorilla is
// throwing, no arm in play ends because its gorilla's action changed.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';

test('a gorilla that keeps its arms swinging does it for the arms of the other gorilla too', () => {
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
    arm.control.partnerIdentity = { kind: 'intent', name: 'swing' };
  }

  assert.equal(firstArm.shouldKeepSwinging(), false);
  assert.equal(secondArm.shouldKeepSwinging(), false);

  secondGorilla.keepArmsSwinging();
  assert.equal(firstArm.shouldKeepSwinging(), true);
  assert.equal(secondArm.shouldKeepSwinging(), true);

  firstGorilla.letArmsEnd();
  assert.equal(firstArm.shouldKeepSwinging(), false);
  assert.equal(secondArm.shouldKeepSwinging(), false);
});
