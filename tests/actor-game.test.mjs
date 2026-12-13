import { initializeLegacySpawn } from './actor-intent-fixture.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnPreset } from '../dist/game/entities/spawn_presets.js';
import { actorStateImage } from './actor-native-state.mjs';
import { installReferenceActorGame } from './actor-reference.mjs';
import { recordLevelGame } from './level-game-fixture.mjs';

async function recordEffect(graphics, command, reference) {
  let nativeFrames = 0;
  let spawned = false;
  const snapshots = [];
  const run = await recordLevelGame(1, 0, graphics, 'checkpoint-restart', false, {
    setup(game) {
      if (reference) {
        installReferenceActorGame(game);
      }
    },
    stateImage: actorStateImage,
    frame(game, frame) {
      const state = game.components;

      snapshots.push(actorStateImage(state));

      if (frame === 10) {
        const free = state.entities.findFreeEntitySlot();

        assert.ok(free.found);
        const result = initializeLegacySpawn(state, free.slot, SpawnPreset.SpeechBubble, command);

        assert.equal(result.initialized, true, 'The effect actually spawns in the live game');
        spawned = true;
      }

      for (let slot = 0; slot < state.entities.items.length; slot++) {
        if (state.actors.get(slot)?.framesPresented > 0) {
          nativeFrames++;
        }
      }
    },
  });

  assert.ok(spawned);
  assert.equal(nativeFrames > 0, !reference, 'Only the migrated run executes an actor class');

  return { ...run, snapshots };
}

for (const graphics of ['cga', 'ega']) {
  for (const command of [0, 1, 2]) {
    test(`${graphics}: native kind 13 animation ${command} preserves live frames, state and timed sound`, async () => {
      const before = await recordEffect(graphics, command, true);
      const after = await recordEffect(graphics, command, false);

      assert.deepEqual(after.rendered, before.rendered, 'Every presented frame and tick');

      for (let frame = 0; frame < after.snapshots.length; frame++) {
        const actual = after.snapshots[frame];
        const expected = before.snapshots[frame];
        const differences = [...actual.keys()]
          .filter((i) => actual[i] !== expected[i])
          .map((i) => ({ offset: i.toString(16), actual: actual[i], expected: expected[i] }));

        assert.deepEqual(differences, [], `frame ${frame}: full state`);
      }

      assert.deepEqual(
        after.boundaries,
        before.boundaries,
        'Full projected state and lifecycle boundaries',
      );
      assert.deepEqual(after.randomCalls, before.randomCalls, 'Random call order');
      assert.deepEqual(after.sounds, before.sounds, 'Timed tone/noise/silence requests');
    });
  }
}
