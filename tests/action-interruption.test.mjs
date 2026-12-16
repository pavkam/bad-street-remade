// What may break an action is the actor's `actionMode`. A script says it with `setInterruption`; setting an
// action aside and resuming it restores nothing of it: the resumed action is broken by what the
// interrupting action left behind. (Written against the behavior before the selection's own
// `interruption` option was removed, and unchanged by it.)
import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';
import { ScriptSignal } from '../dist/game/scripting.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { Interruption } from '../dist/game/playfield/slots.js';

function mafioso() {
  const { game, services } = actorFixture(SpawnPreset.MafiosoFromRight);

  return { actor: game.actors.get(1), services };
}

/** An action that says it is broken by hits only, and waits. */
const hitsOnly = (actor) => ({
  *create() {
    actor.setInterruption(Interruption.ByHitsOnly);

    for (;;) {
      yield ScriptSignal.Pause;
    }
  },
});

/** An interrupting action that says `during`, then `after`, and resumes the one set aside. */
const interrupter = (actor, during, after) => ({
  *create() {
    actor.setInterruption(during);
    yield ScriptSignal.Pause;
    actor.setInterruption(after);
    yield actor.resume();
  },
});

function setAsideThenInterrupt(during, after) {
  const { actor, services } = mafioso();

  actor.servicesValue = services;
  actor.beginBehavior(hitsOnly(actor));
  actor.advance(services);
  assert.equal(
    actor.state.actionMode,
    Interruption.ByHitsOnly,
    'the verb in the middle took effect',
  );
  actor.setAsideAction();
  actor.beginBehavior(interrupter(actor, during, after));
  actor.advance(services);

  return { actor, services };
}

test('while the interrupting action runs, the mode is the one it said', () => {
  const { actor } = setAsideThenInterrupt(Interruption.ByNothing, Interruption.ByAnything);

  assert.equal(actor.state.actionMode, Interruption.ByNothing);
});

test('a resumed action is broken by what the interrupting action left, not by what it said itself', () => {
  const { actor, services } = setAsideThenInterrupt(
    Interruption.ByNothing,
    Interruption.ByAnything,
  );

  actor.advance(services);
  assert.equal(actor.state.actionMode, Interruption.ByAnything);
});

test('nothing gives a resumed action its own mode back', () => {
  const { actor, services } = setAsideThenInterrupt(
    Interruption.ByAnything,
    Interruption.ByNothing,
  );

  actor.advance(services);
  assert.equal(actor.state.actionMode, Interruption.ByNothing);
});
