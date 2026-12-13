import { actorDecisionSnapshot, initializeLegacySpawn } from './actor-intent-fixture.mjs';
import assert from 'node:assert/strict';
import { installReferenceActors } from './actor-reference.mjs';
import { GameComponents } from '../dist/game/components.js';
import { SpawnPreset } from '../dist/game/entities/spawn_presets.js';
import { actorMotionDirections, actorStateImage } from './actor-native-state.mjs';

export function actorFixture(reference, preset, command) {
  let randomCalls = 0;
  const game = new GameComponents(undefined, (limit) => (++randomCalls * 37) % limit);

  if (reference) {
    installReferenceActors(game);
  }

  game.session.mode = { kind: 'players', count: 1 };
  game.session.activePlayerOrdinal = 1;
  game.session.active.variant = 1;
  game.scenes.resetStageAttackProgress();
  game.entityAssets.resetEntityPool();
  game.session.initializeEntityHeightLanes();
  assert.equal(
    initializeLegacySpawn(game, 0, SpawnPreset.Player, preset === SpawnPreset.Player ? command : 0)
      .initialized,
    true,
  );

  if (preset !== SpawnPreset.Player) {
    assert.equal(initializeLegacySpawn(game, 1, preset, command).initialized, true);
  }

  game.entities.items[0].x = 100;
  game.entities.items[1].x = 150;
  const controls = { read: () => undefined, readActiveLowControls: () => 255 };
  const services = game.actionFrames.createEntityActionServices({ controls, redrawLives() {} });

  return { game, services, randomCalls: () => randomCalls };
}

export function compareActor(preset, command, updates = 80) {
  const before = actorFixture(true, preset, command);
  const after = actorFixture(false, preset, command);

  for (let tick = 0; tick < updates; tick++) {
    for (const side of [before, after]) {
      side.game.actionFrames.advanceEntityActionFrames(side.services);
    }

    assert.deepEqual(
      actorDecisionSnapshot(after.game),
      actorDecisionSnapshot(before.game),
      `tick ${tick}: action decisions`,
    );
    const expected = actorStateImage(before.game);
    const actual = actorStateImage(after.game);
    const differences = [...actual.keys()]
      .filter((index) => actual[index] !== expected[index])
      .map((index) => ({
        offset: index.toString(16),
        actual: actual[index],
        expected: expected[index],
      }));

    assert.deepEqual(differences.slice(0, 30), [], `tick ${tick}: semantic state`);
    assert.deepEqual(
      actorMotionDirections(after.game),
      actorMotionDirections(before.game),
      `tick ${tick}: motion direction`,
    );
    assert.equal(after.randomCalls(), before.randomCalls(), `tick ${tick}: randomness`);
  }

  return after;
}
