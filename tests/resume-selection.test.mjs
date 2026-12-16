// What a resumed action leaves as the actor's last selection (the identity the linked actors and the
// timeout compare): the selection that interrupted it when a request did, otherwise the spawn's default.
import assert from 'node:assert/strict';
import test from 'node:test';
import { beginAction } from '../dist/game/actors/action-cycle.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { ScriptSignal } from '../dist/game/scripting.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';

function mafioso() {
  const { game, services } = actorFixture(SpawnPreset.MafiosoFromRight);

  return { actor: game.actors.get(1), services };
}

const waitsForever = {
  *create() {
    for (;;) {
      yield ScriptSignal.Pause;
    }
  },
};

test('an action set aside by a reaction resumes with the default selection as the last one', () => {
  const { actor, services } = mafioso();

  actor.servicesValue = services;
  actor.beginBehavior(waitsForever);
  actor.advance(services);
  actor.setAsideAction();
  actor.control.lastSelection = null;
  actor.resume();
  assert.deepEqual(actor.control.lastSelection.identity, actor.initialBehavior('default').identity);
});

test('an action set aside by a request resumes with the requesting selection as the last one', () => {
  const { actor, services } = mafioso();
  const interrupter = actor.select(function* () {
    yield actor.resume();
  }, 'interrupter');

  actor.servicesValue = services;
  actor.beginBehavior(waitsForever);
  actor.advance(services);
  actor.control.interruptRequested = true;
  beginAction(actor, interrupter, services);
  assert.equal(actor.control.lastSelection, interrupter);
});

// The one difference to when this was written (a field filled at the spawn and left behind by the last
// request): a later set-aside by a reaction no longer resumes with that request's selection. Over the
// suite and the 6308 compare-builds scenarios it did not occur (4217 resumes).
test('a reaction setting an action aside after a request did resumes with the default again', () => {
  const { actor, services } = mafioso();
  const interrupter = actor.select(function* () {
    actor.setAsideAction();
    yield actor.resume();
  }, 'interrupter');

  actor.servicesValue = services;
  actor.beginBehavior(waitsForever);
  actor.advance(services);
  actor.control.interruptRequested = true;
  beginAction(actor, interrupter, services);
  assert.deepEqual(actor.control.lastSelection.identity, actor.initialBehavior('default').identity);
});
