import { beginAction } from '../dist/units/action-cycle.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../dist/game.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';
import { MotionFrames } from '../dist/units/facing.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { framesPresented, isRunning } from './adapters/engine-views.mjs';

function fixture(behavior = SpawnBehavior.Default, preset = SpawnPreset.SpeechBubble) {
  const game = new Game({ randomInteger: () => 0 });

  game.playfield.spawner.clearSlots();
  game.slots.items[0].x = 500;
  const result = game.playfield.spawner.spawn(game.slots.at(1), game.cast.spawns[preset], behavior);

  assert.equal(result, 'spawned');
  game.slots.items[1].motion.framesLeft = MotionFrames.Continuous;
  const releases = [];
  const services = game.playfield.createServices({
    redrawLives() {
      assert.fail('Effect changed lives');
    },
  });
  const release = services.leaveRoom;

  services.leaveRoom = (actor) => {
    releases.push(actor.index);
    release(actor);
  };

  return { game, services, releases };
}

for (const [behavior, totalFrames] of [
  [SpawnBehavior.Default, 9],
  [SpawnBehavior.NiceDogBubble, 9],
  [SpawnBehavior.ExclamationBubble, 1],
]) {
  test(`speech bubble ${behavior} presents its full animation and releases its slot once`, () => {
    const after = fixture(behavior);

    for (let tick = 0; tick < 40; tick++) {
      after.game.playfield.advanceAnimations(after.services);
    }

    const actor = after.game.actors.get(1);

    assert.ok(actor);
    assert.equal(framesPresented(actor), totalFrames);
    assert.equal(actor.removed, true);
    assert.deepEqual(after.releases, [1]);
  });
}

test('native actor instances are discarded when a slot is reused or the pool is reset', () => {
  const { game, services } = fixture();

  game.playfield.advanceAnimations(services);
  const first = game.actors.get(1);

  assert.ok(first);
  assert.equal(first.state, game.slots.items[1]);
  game.playfield.spawner.leaveRoom(game.slots.at(1));
  game.slots.items[1].role = undefined;
  game.slots.items[1].standing = undefined;
  game.playfield.spawner.spawn(
    game.slots.at(1),
    game.cast.spawns[SpawnPreset.SpeechBubble],
    SpawnBehavior.NiceDogBubble,
  );
  assert.notEqual(game.actors.get(1), first);
  assert.equal(isRunning(first), false);
  game.playfield.advanceAnimations(services);
  assert.notEqual(game.actors.get(1), first);
  game.playfield.spawner.clearSlots();
  assert.equal(game.actors.get(1), undefined);
});

test('the ride-in starts a native sequence and session reset disposes it', () => {
  const { game, services } = fixture(SpawnBehavior.Default, SpawnPreset.Motorcyclist);

  game.playfield.advanceAnimations(services);
  const actor = game.actors.get(1);

  assert.ok(isRunning(actor));
  const native = game.actors.get(1);
  const result = beginAction(
    native,
    native.select(native.beginFixedRecovery.bind(native), 'recovery'),
    services,
  );

  assert.equal(result.kind, 'actor');
  assert.equal(isRunning(actor), true);
  assert.equal(native.control.lastSelection.identity.name, 'recovery');
  game.actors.clear();
  assert.equal(game.actors.get(1), undefined);
});
