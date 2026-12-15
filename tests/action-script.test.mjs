// The order in which the running action is cancelled matters because cancelling runs the behavior's
// finally blocks, which can read the actor: resuming sets the last selection before the running
// action is cancelled, and starting an action clears `removed` after the old one was cancelled.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { ScriptSignal } from '../dist/game/scripting.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';

function mafioso() {
  const { game, services } = actorFixture(SpawnPreset.MafiosoFromRight);

  return { actor: game.actors.get(1), services };
}

const waiting = (onCancel) => ({
  *create() {
    try {
      for (;;) {
        yield ScriptSignal.Pause;
      }
    } finally {
      onCancel();
    }
  },
});

test('resume sets the last selection before the running action is cancelled', () => {
  const { actor, services } = mafioso();
  let seen;

  actor.beginBehavior(waiting(() => {}));
  actor.advance(services);
  actor.setAsideAction();
  actor.control.lastSelection = actor.control.defaultSelection;
  actor.beginBehavior(waiting(() => (seen = actor.control.lastSelection)));
  actor.advance(services);
  actor.servicesValue = services;
  actor.resume();
  assert.equal(seen, actor.control.resumeSelection);
});

test('an action that is replaced is cancelled before the new one clears removed', () => {
  const { actor, services } = mafioso();
  let removedWhenCancelled;

  actor.beginBehavior(
    waiting(() => {
      removedWhenCancelled = actor.removed;
    }),
  );
  actor.advance(services);
  actor.removed = true;
  actor.beginBehavior(waiting(() => {}));
  assert.equal(removedWhenCancelled, true);
  assert.equal(actor.removed, false);
});

test('a set-aside action survives the action that replaces it and is cancelled with the actor', () => {
  const { actor, services } = mafioso();
  const cancelled = [];

  actor.beginBehavior(waiting(() => cancelled.push('first')));
  actor.advance(services);
  actor.setAsideAction();
  actor.beginBehavior(waiting(() => cancelled.push('second')));
  actor.advance(services);
  assert.deepEqual(cancelled, []);
  actor.dispose();
  assert.deepEqual(cancelled.sort(), ['first', 'second']);
});
