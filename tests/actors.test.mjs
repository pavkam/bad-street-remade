import { sourceOf } from './adapters/buttons.mjs';
import { beginAction } from '../dist/game/actors/action-cycle.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { resetSessionWorkspace } from '../dist/game/session/reset.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { MotionPhase } from '../dist/game/entities/motion-rules.js';
import { SpawnBehavior } from '../dist/game/actors/action.js';
import { framesPresented, isRunning } from './adapters/engine-views.mjs';

function fixture(behavior = SpawnBehavior.Default) {
  const game = new GameComponents(() => 0);

  game.entityAssets.resetEntityPool();
  game.session.initializeEntityHeightLanes();
  game.entities.items[0].x = 500;
  const result = game.entityAssets.initializeEntityFromDescriptor(
    1,
    SpawnPreset.SpeechBubble,
    behavior,
  );

  assert.equal(result.initialized, true);
  game.entities.items[1].motionPhase = MotionPhase.Continuous;
  const releases = [];
  const services = game.actionFrames.createEntityActionServices({
    controls: sourceOf(0),
    redrawLives() {
      assert.fail('Effect changed lives');
    },
  });
  const release = services.releaseAsset;

  services.releaseAsset = (slot) => {
    releases.push(slot);
    release(slot);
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
      after.game.actionFrames.advanceEntityActionFrames(after.services);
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

  game.actionFrames.advanceEntityActionFrames(services);
  const first = game.actors.get(1);

  assert.ok(first);
  assert.equal(first.state, game.entities.items[1]);
  game.entityAssets.releaseEntityAssetStorage(1);
  game.entities.items[1].role = undefined;
  game.entities.items[1].artwork = undefined;
  game.entityAssets.initializeEntityFromDescriptor(
    1,
    SpawnPreset.SpeechBubble,
    SpawnBehavior.NiceDogBubble,
  );
  assert.notEqual(game.actors.get(1), first);
  assert.equal(isRunning(first), false);
  game.actionFrames.advanceEntityActionFrames(services);
  assert.notEqual(game.actors.get(1), first);
  game.entityAssets.resetEntityPool();
  assert.equal(game.actors.get(1), undefined);
});

test('shared recovery starts a native sequence and session reset disposes it', () => {
  const { game, services } = fixture();

  game.actionFrames.advanceEntityActionFrames(services);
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
  resetSessionWorkspace(game);
  assert.equal(game.actors.get(1), undefined);
});
