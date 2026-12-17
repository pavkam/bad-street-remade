// A hold that ends (whenHoldEnds) remembers that it saw the attacker move on while it was asked, and
// then recovers by refreshing instead of finishing the held move. Each move below starts as the game
// starts it, by the selection its impact answers with, and is run through a whole update: the reaction
// fires and the response that runs is the recovering one.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/combat/impact.js';
import { ActorBeat } from '../dist/units/actor-engine.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { HoldState } from '../dist/combat/hold.js';
import { Interruption } from '../dist/units/state.js';

/**
 * A mafioso struck by `impact`, linked to the player, with its reaction installed; calls are recorded.
 * The reaction starts as the game starts it: the selection the actor answers the impact with sets what
 * may interrupt it, then its behavior begins (see startSelection), so the lock comes from the selection.
 */
function victimIn(impact) {
  const { game, services } = actorFixture(SpawnPreset.MafiosoFromRight);
  const actor = game.actors.get(1);
  const player = game.slots.items[0];
  const calls = [];

  actor.state.partner = player;
  player.holdState = HoldState.Selected;

  for (const name of ['refresh', 'face', 'leaveAtScreenEdge', 'changeSize']) {
    const original = actor[name].bind(actor);

    actor[name] = (...args) => {
      calls.push(name);

      // A refresh would start the next action; what matters is that it was asked for, and by whom.
      return name === 'refresh' ? ActorBeat.Pause : original(...args);
    };
  }

  const selection = actor.impactResponse(impact);

  assert.ok(selection, 'the mafioso reacts to the impact');
  actor.setInterruption(selection.interruption);
  actor.beginBehavior(selection.behavior);

  // Run the move until it has installed its reaction.
  for (let tick = 0; tick < 12 && actor.reactions.installed.always === null; tick++) {
    actor.advance(services);
  }

  assert.notEqual(actor.reactions.installed.always, null, 'the move installs its reaction');
  assert.equal(actor.state.actionMode, Interruption.ByNothing, 'the selection locks the reaction');
  calls.length = 0;

  return { actor, player, services, calls };
}

/** One update with the player's hold state at `state`: the reaction's test, then the response. */
function update({ actor, player, services }, state) {
  player.holdState = state;
  actor.beforeFrame(services);
  actor.advance(services);
}

test('a held strike whose linked attack is over recovers by refreshing, not by finishing the strike', () => {
  const victim = victimIn(Impact.HeldStrike);

  update(victim, HoldState.Idle);
  assert.deepEqual(victim.calls.slice(0, 1), ['refresh']);
});

test('a held combo whose linked attack is over recovers by refreshing, and stays locked', () => {
  const victim = victimIn(Impact.Combination);

  update(victim, HoldState.Idle);
  assert.equal(victim.calls[0], 'refresh');
  assert.equal(victim.actor.state.actionMode, Interruption.ByNothing);
});

test('a transformed hit whose link is idle restores the artwork, not the spin that leaves the screen', () => {
  const victim = victimIn(Impact.Transform);

  update(victim, HoldState.Idle);
  assert.equal(victim.calls.includes('leaveAtScreenEdge'), false);
  assert.equal(victim.calls[0], 'changeSize');
});
