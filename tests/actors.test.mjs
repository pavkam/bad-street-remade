import { beginAction } from '../dist/units/action-cycle.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { MotionFrames } from '../dist/units/facing.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { framesPresented, isRunning } from './adapters/engine-views.mjs';
import { bringIn, emptyStreet } from './adapters/street-units.mjs';

function fixture(behavior = SpawnBehavior.Default, preset = 'speech-bubble') {
  const game = createGame({ randomInteger: () => 0 });

  game.playfield.units.player.x = 500;
  const unit = bringIn(game, preset, { behavior });

  unit.state.motion.framesLeft = MotionFrames.Continuous;
  const releases = [];
  const services = {
    redrawLives() {
      assert.fail('Effect changed lives');
    },
  };
  const leave = game.playfield.units.leave;

  game.playfield.units.leave = (state) => {
    releases.push(state);
    leave(state);
  };

  return { game, unit, services, releases };
}

for (const [behavior, totalFrames] of [
  [SpawnBehavior.Default, 9],
  [SpawnBehavior.NiceDogBubble, 9],
  [SpawnBehavior.ExclamationBubble, 1],
]) {
  test(`speech bubble ${behavior} presents its full animation and leaves the street once`, () => {
    const after = fixture(behavior);

    for (let tick = 0; tick < 40; tick++) {
      after.game.playfield.units.advanceAnimations(after.services);
    }

    const actor = after.unit;

    assert.equal(framesPresented(actor), totalFrames);
    assert.equal(actor.removed, true);
    assert.deepEqual(after.releases, [actor.state]);
    assert.equal(actor.state.standing, undefined);
    assert.deepEqual(after.game.playfield.units.present(), []);
  });
}

test('a unit that leaves keeps its state without a role, the next one is another, and a new stage stops both', () => {
  const { game, unit: first, services } = fixture();
  const left = first.state;

  game.playfield.units.advanceAnimations(services);
  game.playfield.units.leave(left);
  assert.equal(left.role, undefined);
  assert.equal(left.standing, undefined);
  assert.equal(game.playfield.units.unitOf(left), first, "one that has left is still its state's");
  assert.deepEqual(game.playfield.units.present(), []);

  const second = bringIn(game, 'speech-bubble', { behavior: SpawnBehavior.NiceDogBubble });

  assert.notEqual(second, first);
  assert.notEqual(second.state, left, 'the newcomer has a state of its own');
  assert.equal(left.role, undefined, 'and the one that left stays gone');
  game.playfield.units.advanceAnimations(services);
  assert.deepEqual(game.playfield.units.present(), [second]);
  assert.equal(isRunning(second), true);

  emptyStreet(game);
  assert.equal(isRunning(first), false);
  assert.equal(isRunning(second), false);
  assert.equal(game.playfield.units.unitOf(left), undefined);
  assert.equal(game.playfield.units.unitOf(second.state), undefined);
  assert.equal(second.state.role, undefined);
  assert.deepEqual(game.playfield.units.present(), []);
});

test('the ride-in starts a native sequence and session reset disposes it', () => {
  const { game, unit: actor, services } = fixture(SpawnBehavior.Default, 'motorcyclist');

  game.playfield.units.advanceAnimations(services);
  assert.ok(isRunning(actor));
  const native = actor;
  const result = beginAction(
    native,
    native.select(native.beginFixedRecovery.bind(native), 'recovery'),
    services,
  );

  assert.equal(result.kind, 'unit');
  assert.equal(isRunning(actor), true);
  assert.equal(native.control.lastSelection.identity.name, 'recovery');
  game.playfield.units.clear();
  assert.equal(isRunning(actor), false);
  assert.equal(game.playfield.units.unitOf(actor.state), undefined);
});

test('a timed-out motorcyclist frees both places for the next rider', () => {
  const { game, unit, services } = fixture(SpawnBehavior.Default, 'motorcyclist');

  beginAction(unit, unit.answerToTimeout(), services);
  assert.equal(unit.removed, true);
  assert.deepEqual(game.playfield.units.present(), []);
  assert.notEqual(bringIn(game, 'motorcyclist'), unit);
});
