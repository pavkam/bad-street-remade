import {
  initializeLegacySpawn,
  isFrozenActors,
  prepareActions,
  requestJumpInterruption,
} from './actor-intent-fixture.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFixture } from './actor-native-fixture.mjs';
import { actorMotionDirections, actorStateImage } from './actor-native-state.mjs';
import { SpawnPreset } from '../dist/game/entities/spawn_presets.js';

function sameState(before, after, tick) {
  const expected = actorStateImage(before.game);
  const actual = actorStateImage(after.game);
  const differences = [...actual.keys()]
    .filter((index) => actual[index] !== expected[index])
    .map((index) => ({
      offset: index.toString(16),
      actual: actual[index],
      expected: expected[index],
    }));

  assert.deepEqual(differences.slice(0, 30), [], `tick ${tick}: projected semantic state`);
  assert.deepEqual(actorMotionDirections(after.game), actorMotionDirections(before.game));
}

test('an interrupted kind-1 routine resumes its actual suspended generator', () => {
  const before = actorFixture(true, SpawnPreset.MafiosoA, 0);
  const after = actorFixture(false, SpawnPreset.MafiosoA, 0);
  let interrupted = false;

  for (let tick = 0; tick < 120; tick++) {
    for (const side of [before, after]) {
      if (tick === 4) {
        requestJumpInterruption(side.game, 1);
      }

      prepareActions(side.game);
      side.game.actionFrames.advanceEntityActionFrames(side.services);

      if (tick === 4) {
        assert.equal(
          isFrozenActors(side.game)
            ? side.game.entities.items[1].previousCommand === 10
            : side.game.actors.get(1).control.lastSelection?.identity.name === 'signal:Jump',
          true,
        );
        interrupted = true;
      }
    }

    sameState(before, after, tick);
    assert.equal(after.randomCalls(), before.randomCalls());
  }

  assert.ok(interrupted);
});

for (const preset of [SpawnPreset.InvisibleScalper, SpawnPreset.Scalper]) {
  for (const random of [20, 180]) {
    for (const blocked of ['none', 'asset', 'pool', 'timeout']) {
      test(`carrier ${preset}, random ${random}, blocked ${blocked}: bomb/life drops remain mutually exclusive`, () => {
        const before = actorFixture(true, preset, 0);
        const after = actorFixture(false, preset, 0);
        let maximumDrops = 0;

        for (const side of [before, after]) {
          const state = side.game;

          state.randomInteger = (limit) => random % limit;
          state.entities.items[0].projectedX = 100;
          state.entities.items[1].projectedX = 80;

          if (blocked === 'asset') {
            assert.equal(
              initializeLegacySpawn(state, 2, SpawnPreset.GrannyPurse, 0).initialized,
              true,
            );
            state.entities.items[2].actionLockTicks = 2;
          } else if (blocked === 'pool') {
            for (const actor of state.entities.items.slice(2)) {
              actor.role = 3;
              actor.actionLockTicks = 2;
            }
          }
        }

        for (let tick = 0; tick < 36; tick++) {
          for (const side of [before, after]) {
            if (blocked === 'timeout' && tick === 1) {
              side.game.entities.items[1].timeoutTrigger = 1;
            }

            side.game.actionFrames.advanceEntityActionFrames(side.services);
          }

          sameState(before, after, tick);
          const drops = after.game.entities.items.filter(
            (actor) => actor.role === 16 || actor.role === 19,
          ).length;

          assert.ok(drops <= 1, 'Bomb and life never coexist');
          maximumDrops = Math.max(maximumDrops, drops);
        }

        assert.equal(maximumDrops, blocked === 'none' ? 1 : 0, 'The drop path actually executes');
      });
    }
  }
}
