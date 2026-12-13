import {
  actorDecisionSnapshot,
  initializeLegacySpawn,
  requestJumpInterruption,
} from './actor-intent-fixture.mjs';
import { installReferenceActorGame } from './actor-reference.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { ENTITY_DESCRIPTORS } from '../dist/data/entities.js';
import { actorStateImage } from './actor-native-state.mjs';
import { recordLevelGame } from './level-game-fixture.mjs';

async function runActor(preset, graphics, reference, interrupted = false) {
  let spawned = false;
  let targetSlot = null;
  let nativeFrames = 0;
  let interruption = false;
  const snapshots = [];
  const decisions = [];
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
      decisions.push(actorDecisionSnapshot(state));

      if (frame === 10) {
        const player = state.entities.playerEntitySlot;

        if (preset === 0) {
          spawned = true;
          targetSlot = player;
        } else {
          // Release existing opponents identically so this test actually allocates the requested family.
          for (let slot = 0; slot < state.entities.items.length; slot++) {
            const actor = state.entities.items[slot];

            if (slot === player || actor.role >= 128) {
              continue;
            }

            state.entityAssets.releaseEntityAssetStorage(slot);
            actor.role = 255;
            actor.assetVariant = 255;
            state.actors.release(slot);
          }

          const free = state.entities.findFreeEntitySlot();

          assert.ok(free.found);
          const result = initializeLegacySpawn(state, free.slot, preset, 0);

          assert.equal(result.initialized, true, 'Requested actor really enters the live engine');
          spawned = true;
          targetSlot = free.slot;
        }
      }

      if (interrupted && frame === 14 && targetSlot !== null) {
        requestJumpInterruption(state, targetSlot);
        interruption = true;
      }

      if (targetSlot !== null && state.actors.get(targetSlot)?.framesPresented > 0) {
        nativeFrames++;
      }
    },
  });

  assert.ok(spawned);
  assert.equal(nativeFrames > 0, !reference, 'Native classes actually execute');
  assert.equal(interruption, interrupted);

  return { ...run, snapshots, decisions };
}

function compare(before, after) {
  assert.deepEqual(
    after.decisions,
    before.decisions,
    'Action choices, requests and death transitions',
  );
  assert.deepEqual(after.rendered, before.rendered, 'Every frame, mode and tick');

  for (let frame = 0; frame < after.snapshots.length; frame++) {
    const actual = after.snapshots[frame];
    const expected = before.snapshots[frame];
    const differences = [...actual.keys()]
      .filter((index) => actual[index] !== expected[index])
      .map((index) => ({
        offset: index.toString(16),
        actual: actual[index],
        expected: expected[index],
      }));

    assert.deepEqual(
      differences.slice(0, 30),
      [],
      `frame ${frame}: full state except explicitly retired action storage`,
    );
  }

  assert.deepEqual(
    after.boundaries,
    before.boundaries,
    'Lifecycle and complete projected semantic state',
  );
  assert.deepEqual(after.randomCalls, before.randomCalls, 'Random request order');
  assert.deepEqual(after.sounds, before.sounds, 'Timed sound requests');
}

for (const graphics of ['cga', 'ega']) {
  for (const [preset, descriptor] of ENTITY_DESCRIPTORS.entries()) {
    if (ENTITY_DESCRIPTORS.findIndex((entry) => entry.role === descriptor.role) !== preset) {
      continue;
    }

    test(`${graphics}: actor ${descriptor.role} preserves live frames, state, death/restart and timed sound`, async () => {
      compare(await runActor(preset, graphics, true), await runActor(preset, graphics, false));
    });
  }

  test(`${graphics}: native interrupted actor action resumes the suspended sequence`, async () => {
    compare(await runActor(1, graphics, true, true), await runActor(1, graphics, false, true));
  });
}
