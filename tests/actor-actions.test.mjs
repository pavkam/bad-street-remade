import assert from 'node:assert/strict';
import test from 'node:test';
import { ActorSignal, Impact } from '../dist/game/actors/action.js';
import { SpawnPreset } from '../dist/game/entities/spawn_presets.js';
import { ActionMode, ControlButton } from '../dist/game/game-rules.js';
import { actorFixture } from './actor-native-fixture.mjs';
import { actorDecisionSnapshot, prepareActions } from './actor-intent-fixture.mjs';
import { actorStateImage } from './actor-native-state.mjs';

for (const preset of [
  SpawnPreset.Player,
  SpawnPreset.MafiosoA,
  SpawnPreset.BasketBaller,
  SpawnPreset.GrannyA,
  SpawnPreset.Gorilla,
  SpawnPreset.Bulldog,
  SpawnPreset.KarateGuy,
  SpawnPreset.Fatty,
]) {
  test(`actor preset ${preset}: typed impacts preserve request eligibility and action decisions`, () => {
    for (const impact of Object.values(Impact)) {
      for (const mode of [ActionMode.Interruptible, ActionMode.ForcedOnly, ActionMode.Locked]) {
        const before = actorFixture(true, preset, 0);
        const after = actorFixture(false, preset, 0);
        const slot = preset === SpawnPreset.Player ? 0 : 1;

        before.game.entities.items[slot].actionMode = mode;
        after.game.entities.items[slot].actionMode = mode;
        before.game.entities.items[slot].pendingCommand = impact | 128;
        after.game.actors.get(slot).requestImpact(impact);

        for (let tick = 0; tick < 8; tick++) {
          for (const side of [before, after]) {
            prepareActions(side.game);
            side.game.actionFrames.advanceEntityActionFrames(side.services);
          }

          const context = `impact ${impact}, mode ${mode}, tick ${tick}`;

          assert.deepEqual(
            actorDecisionSnapshot(after.game),
            actorDecisionSnapshot(before.game),
            context,
          );
          assert.deepEqual(actorStateImage(after.game), actorStateImage(before.game), context);
          assert.equal(after.randomCalls(), before.randomCalls(), context);
        }
      }
    }
  });
}

test('an actor owns isolated action state and disposes it when its slot is reused', () => {
  const { game } = actorFixture(false, SpawnPreset.MafiosoA, 0);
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
  const { game } = actorFixture(false, SpawnPreset.KarateGuy, 0);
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
