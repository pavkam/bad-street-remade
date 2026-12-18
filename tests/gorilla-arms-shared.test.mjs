// One gorilla's signal reaches every flying arm (one flag holds it): while any gorilla is
// throwing, no arm in play ends because its gorilla's action changed.
import assert from 'node:assert/strict';
import test from 'node:test';
import { UnitKind } from '../dist/units/kinds.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { standIn } from './adapters/street-units.mjs';

test('a gorilla that keeps its arms swinging does it for the arms of the other gorilla too', () => {
  const { game, unit: firstGorilla } = actorFixture('gorilla');

  // Kinds only: the arms and the second gorilla need no room for what is asked of them here.
  const [firstArm, secondGorilla, secondArm] = [
    UnitKind.GorillaAttack,
    UnitKind.Gorilla,
    UnitKind.GorillaAttack,
  ].map((kind) => standIn(game, undefined, kind));

  // Each arm is its gorilla's, linked to an action its gorilla is no longer doing.
  for (const [gorilla, arm] of [
    [firstGorilla, firstArm],
    [secondGorilla, secondArm],
  ]) {
    gorilla.becomePartnerOf(arm);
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
