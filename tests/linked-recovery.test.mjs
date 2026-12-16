// A reaction whose test is linkedRecoveryReady or linkedRecoveryIdle changes the response it will run
// while it is being asked (the test sees the linked state, and the victim recovers by refreshing instead
// of finishing the held move). Each move below is run through a whole update: the reaction fires and the
// response that runs is the changed one.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Interruption, LinkedState } from '../dist/game/actors/action.js';
import { heldStrikeReaction } from '../dist/game/actors/combat/held-strike.js';
import { heldComboReaction } from '../dist/game/actors/combat/lift.js';
import { transformedHitReaction } from '../dist/game/actors/combat/transform.js';
import { ScriptSignal } from '../dist/game/scripting.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';

/** A mafioso in the move, linked to the player, with its reaction installed; calls are recorded. */
function victimIn(move) {
  const { game, services } = actorFixture(SpawnPreset.MafiosoFromRight);
  const actor = game.actors.get(1);
  const player = game.entities.items[0];
  const calls = [];

  actor.state.linked = player;
  player.linkedState = LinkedState.Selected;

  for (const name of ['refresh', 'face', 'leaveAtScreenEdge', 'replaceAsset']) {
    const original = actor[name].bind(actor);

    actor[name] = (...args) => {
      calls.push(name);

      // A refresh would start the next action; what matters is that it was asked for, and by whom.
      return name === 'refresh' ? ScriptSignal.Pause : original(...args);
    };
  }

  actor.beginBehavior({ create: () => move(actor) });

  // Run the move until it has installed its reaction.
  for (let tick = 0; tick < 12 && actor.reactions.installed.always === null; tick++) {
    actor.advance(services);
  }

  assert.notEqual(actor.reactions.installed.always, null, 'the move installs its reaction');
  calls.length = 0;

  return { actor, player, services, calls };
}

/** One update with the player's linked state at `state`: the reaction's test, then the response. */
function update({ actor, player, services }, state) {
  player.linkedState = state;
  actor.beforeFrame(services);
  actor.advance(services);
}

test('a held strike whose linked attack is over recovers by refreshing, not by finishing the strike', () => {
  const victim = victimIn(heldStrikeReaction);

  update(victim, LinkedState.Idle);
  assert.deepEqual(victim.calls.slice(0, 1), ['refresh']);
});

test('a held combo whose linked attack is over recovers by refreshing, and stays locked', () => {
  const victim = victimIn(heldComboReaction);

  update(victim, LinkedState.Idle);
  assert.equal(victim.calls[0], 'refresh');
  assert.equal(victim.actor.state.actionMode, Interruption.ByNothing);
});

test('a transformed hit whose link is idle restores the artwork, not the spin that leaves the screen', () => {
  const victim = victimIn(transformedHitReaction);

  update(victim, LinkedState.Idle);
  assert.equal(victim.calls.includes('leaveAtScreenEdge'), false);
  assert.equal(victim.calls[0], 'replaceAsset');
});
