// The order in which the running action is cancelled matters because cancelling runs the behavior's
// finally blocks, which can read the actor: resuming sets the last selection before the running
// action is cancelled, and starting an action clears `removed` after the old one was cancelled.
import assert from 'node:assert/strict';
import test from 'node:test';
import { beginAction } from '../dist/game/actors/action-cycle.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { ScriptSignal } from '../dist/game/scripting.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { Interruption } from '../dist/game/entities/pool.js';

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
  actor.setAsideAction(actor.control.defaultSelection);
  actor.control.lastSelection = null;
  actor.beginBehavior(waiting(() => (seen = actor.control.lastSelection)));
  actor.advance(services);
  actor.servicesValue = services;
  actor.resume();
  assert.equal(seen, actor.control.defaultSelection);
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

test('an action that refreshes in the update it began reads the selection it began, not the default', () => {
  const { actor, services } = mafioso();
  const read = [];
  const begun = actor.select(
    function* refreshOnce() {
      if (read.length === 0) {
        yield actor.refresh();
      }

      yield ScriptSignal.Pause;
    },
    'refresh once',
    { interruption: Interruption.ByAnything },
  );
  const readSelection = actor.readSelection.bind(actor);

  actor.readSelection = (controls) => {
    read.push(readSelection(controls));

    return read.at(-1);
  };

  assert.notEqual(begun, actor.defaultSelection);
  beginAction(actor, begun, services);
  assert.equal(read[0], begun);
});
