import assert from 'node:assert/strict';
import test from 'node:test';
import { ActorSignal } from '../dist/combat/signal.js';
import { Impact } from '../dist/combat/impact.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';
import { buttonsOf, ControlButton } from './adapters/buttons.mjs';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { isRunning } from './adapters/engine-views.mjs';

test('an actor owns isolated action state and disposes it when its slot is reused', () => {
  const { game } = actorFixture(SpawnPreset.MafiosoFromRight);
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
  assert.equal(isRunning(actor), false);
});

test('projectile follow-ups use the linked target recovery policy for physical input and impacts', () => {
  const { game } = actorFixture(SpawnPreset.KarateGuy);
  const actor = game.actors.get(1);
  const player = game.actors.get(0);

  actor.state.partner = game.slots.items[0];

  for (let buttons = 0; buttons <= ControlButton.All; buttons++) {
    player.control.lastSelection = player.control.defaultSelection;
    game.input.heldButtons = buttonsOf(buttons);
    player.control.lastSelection = player.readSelection();
    assert.equal(actor.partnerAllowsFollowup(), buttons !== ControlButton.Down, `input ${buttons}`);
  }

  for (const impact of Object.values(Impact)) {
    const response = player.impactResponse(impact);

    if (response === undefined) {
      continue;
    }

    player.control.lastSelection = response;
    assert.equal(actor.partnerAllowsFollowup(), true, `impact ${impact}`);
  }
});
