import assert from 'node:assert/strict';
import test from 'node:test';
import { ActorSignal, Impact } from '../dist/game/actors/action.js';
import { SpawnPreset } from '../dist/game/entities/spawn_presets.js';
import { ControlButton } from '../dist/game/game-rules.js';
import { actorFixture } from './actor-native-fixture.mjs';

test('an actor owns isolated action state and disposes it when its slot is reused', () => {
  const { game } = actorFixture(SpawnPreset.MafiosoA);
  const actor = game.actors.get(1);
  const player = game.actors.get(0);

  assert.notEqual(actor.control, player.control);
  assert.equal(Object.hasOwn(actor.state, 'control'), false);
  actor.requestSignal(ActorSignal.Jump);
  assert.equal(player.control.pending, null);
  game.actors.release(1);
  const replacement = game.actors.create(1);

  assert.notEqual(replacement, actor);
  assert.equal(replacement.control.pending, null);
  assert.equal(actor.running, false);
});

test('projectile follow-ups use the linked target recovery policy for physical input and impacts', () => {
  const { game } = actorFixture(SpawnPreset.KarateGuy);
  const actor = game.actors.get(1);
  const player = game.actors.get(0);

  actor.state.linkedSlot = 0;

  for (const [buttons, allows] of [
    [0, true],
    [ControlButton.Down, false],
    [ControlButton.Left, true],
    [ControlButton.Up, false],
    [ControlButton.Attack, false],
  ]) {
    player.control.lastSelection = player.readSelection({
      readActiveLowControls: () => 255 ^ buttons,
    });
    assert.equal(actor.linkedActorAllowsFollowup(), allows, `input ${buttons}`);
  }

  for (const [impact, allows] of [
    [Impact.Linked, true],
    [Impact.Airborne, false],
    [Impact.Lift, true],
    [Impact.Combination, false],
  ]) {
    player.control.lastSelection = player.impactResponse(impact);
    assert.equal(actor.linkedActorAllowsFollowup(), allows, `impact ${impact}`);
  }
});
