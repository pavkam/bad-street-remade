import { initializeLegacySpawn } from './actor-intent-fixture.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { SpawnPreset } from '../dist/game/entities/spawn_presets.js';
import { MotionPhase } from '../dist/game/game-rules.js';
import { actorStateImage } from './actor-native-state.mjs';
import { installReferenceActors } from './actor-reference.mjs';

function fixture(command, reference) {
  const game = new GameComponents(undefined, () => 0);

  if (reference) {
    installReferenceActors(game);
  }

  const image = {
    get bytes() {
      return actorStateImage(game);
    },
  };

  game.entityAssets.resetEntityPool();
  game.session.initializeEntityHeightLanes();
  game.entities.items[0].x = 500;
  const result = initializeLegacySpawn(game, 1, SpawnPreset.SpeechBubble, command);

  assert.equal(result.initialized, true);
  game.entities.items[1].motionPhase = MotionPhase.Continuous;
  const releases = [];
  const services = game.actionFrames.createEntityActionServices({
    controls: { read: () => undefined, readActiveLowControls: () => 255 },
    redrawLives() {
      assert.fail('Effect changed lives');
    },
  });
  const release = services.releaseAsset;

  services.releaseAsset = (slot) => {
    releases.push(slot);
    release(slot);
  };

  return { game, image, services, releases };
}

for (const command of [0, 1, 2]) {
  test(`speech bubble variant ${command}: complete native animation matches the original interpreter`, () => {
    const before = fixture(command, true);
    const after = fixture(command, false);

    for (let tick = 0; tick < 40; tick++) {
      before.game.actionFrames.advanceEntityActionFrames(before.services);
      after.game.actionFrames.advanceEntityActionFrames(after.services);
      const actual = after.image.bytes;
      const expected = before.image.bytes;
      const differences = [...actual.keys()]
        .filter((i) => actual[i] !== expected[i])
        .map((i) => ({ offset: i.toString(16), actual: actual[i], expected: expected[i] }));

      assert.deepEqual(differences, [], `tick ${tick}: full projected state`);
      assert.deepEqual(after.releases, before.releases, `tick ${tick}: asset release`);
    }

    const actor = after.game.actors.get(1);

    assert.ok(actor);
    assert.equal(actor.framesPresented, command === 2 ? 1 : 9);
    assert.equal(actor.removed, true);
    assert.deepEqual(after.releases, [1]);
  });
}

test('native actor instances are discarded when a slot is reused or the pool is reset', () => {
  const { game, services } = fixture(0, false);

  game.actionFrames.advanceEntityActionFrames(services);
  const first = game.actors.get(1);

  assert.ok(first);
  assert.equal(first.state, game.entities.items[1]);
  game.entityAssets.releaseEntityAssetStorage(1);
  game.entities.items[1].role = 255;
  game.entities.items[1].assetVariant = 255;
  initializeLegacySpawn(game, 1, SpawnPreset.SpeechBubble, 1);
  assert.notEqual(game.actors.get(1), first);
  assert.equal(first.running, false);
  game.actionFrames.advanceEntityActionFrames(services);
  assert.notEqual(game.actors.get(1), first);
  game.entityAssets.resetEntityPool();
  assert.equal(game.actors.get(1), undefined);
});

test('shared recovery starts a native sequence and session reset disposes it', () => {
  const { game, services } = fixture(0, false);

  game.actionFrames.advanceEntityActionFrames(services);
  const actor = game.actors.get(1);

  assert.ok(actor.running);
  const native = game.actors.get(1);
  const result = native.beginAction(
    native.select(native.beginFixedRecovery.bind(native), 'recovery'),
    services,
  );

  assert.equal(result.kind, 'actor');
  assert.equal(actor.running, true);
  assert.equal(actor.animation, 'begin-fixed-recovery');
  game.resetSessionWorkspace();
  assert.equal(game.actors.get(1), undefined);
});
