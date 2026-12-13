import { legacySpawnCommand } from './actor-intent-fixture.mjs';
import { actorStateImage } from './actor-native-state.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn_presets.js';
import { LEVEL_ONE_DEFINITION, LevelOne } from '../dist/game/levels/level_one.js';
import { ENTITY_DESCRIPTORS } from '../dist/data/entities.js';
import { GAME_DEFINITIONS } from '../dist/data/definitions.js';
import { STAGE_DIFFICULTY_STARTS } from '../.analysis/test-data-codecs/stage-programs.js';
import { installReferenceStage } from './stage-reference.mjs';

test('stable kinds distinguish an actor identity from its original spawn presets', () => {
  const kinds = Object.values(EntityKind).filter((value) => typeof value === 'number');
  const presets = Object.values(SpawnPreset).filter((value) => typeof value === 'number');

  assert.deepEqual(
    kinds,
    Array.from({ length: 20 }, (_, index) => index),
  );
  assert.deepEqual(
    [...presets].sort((left, right) => left - right),
    Array.from({ length: 22 }, (_, index) => index),
  );
  assert.equal(ENTITY_DESCRIPTORS[SpawnPreset.MafiosoA].role, EntityKind.Mafioso);
  assert.equal(ENTITY_DESCRIPTORS[SpawnPreset.MafiosoB].role, EntityKind.Mafioso);
  assert.equal(ENTITY_DESCRIPTORS[SpawnPreset.MafiosoA].health, 3);
  assert.equal(ENTITY_DESCRIPTORS[SpawnPreset.MafiosoB].health, 4);
  assert.equal(ENTITY_DESCRIPTORS[SpawnPreset.GrannyA].role, EntityKind.Granny);
  assert.equal(ENTITY_DESCRIPTORS[SpawnPreset.GrannyB].role, EntityKind.Granny);
});

test('stage identities and reachable checkpoints select the native level classes', () => {
  for (let variant = 1; variant <= 10; variant++) {
    const game = new GameComponents();

    game.session.active.variant = variant;
    game.session.active.difficulty = 0;
    game.session.initializeStageSpawnStream();
    assert.equal(game.stage.level instanceof LevelOne, variant === 1);
  }

  const game = new GameComponents();

  game.session.active.variant = 1;
  game.session.active.difficulty = 1;
  game.session.initializeStageSpawnStream();
  assert.equal(game.stage.level.entryCheckpoint, 'second-encounter');
  assert.equal(game.stage.level.definition, LEVEL_ONE_DEFINITION);
  game.session.active.difficulty = 2;
  assert.throws(() => game.session.initializeStageSpawnStream(), /Unsupported stage/);
  assert.equal(game.stage.level, null);

  const custom = new GameComponents({ ...GAME_DEFINITIONS });

  custom.session.active.variant = 1;
  custom.session.initializeStageSpawnStream();
  assert.ok(
    custom.stage.level instanceof LevelOne,
    'Cloned shared definitions still select the authored schedule without a stage table',
  );
});

function fixture(checkpoint, reference, scenario) {
  const game = new GameComponents(undefined, () => 0);

  if (reference) {
    installReferenceStage(game);
  }

  const image = {
    get bytes() {
      return actorStateImage(game);
    },
  };

  game.entityAssets.resetEntityPool();
  game.session.initializeEntityHeightLanes();
  game.session.active.variant = 1;
  game.session.active.difficulty = checkpoint;

  if (reference) {
    game.stage.stageScriptCursor = STAGE_DIFFICULTY_STARTS[1][checkpoint];
    game.stage.pendingDescriptor = 0;
    game.stage.finished = 0;
    game.stage.blockingSpawn = 0;
    game.stage.spawnPosition = 0;
  } else {
    game.session.initializeStageSpawnStream();
  }

  const trace = [];
  let tick = 0;
  let allocations = 0;
  const capacity = game.entities.checkSpawnCapacityAndFindSlot.bind(game.entities);
  const allocate = game.entityAssets.initializeEntityFromDescriptor.bind(game.entityAssets);

  game.entities.checkSpawnCapacityAndFindSlot = () => {
    const result = capacity();

    trace.push({ kind: 'capacity', tick, ...result });

    return result;
  };

  game.entityAssets.initializeEntityFromDescriptor = (slot, preset, command) => {
    allocations++;
    let result;

    // Both outcomes are meaningful: accepted can be true without creating an actor.
    if (scenario === 'allocation-results' && allocations % 7 <= 1) {
      result = { entity: slot, initialized: false, accepted: allocations % 2 === 0 };
    } else {
      result = allocate(slot, preset, command);
    }

    trace.push({
      kind: 'allocation',
      tick,
      slot,
      preset,
      command: legacySpawnCommand(preset, command),
      ...result,
    });

    return result;
  };

  function removeOpponents() {
    for (let slot = 0; slot < game.entities.items.length; slot++) {
      const actor = game.entities.items[slot];

      if (slot === game.entities.playerEntitySlot || actor.role === 255) {
        continue;
      }

      game.entityAssets.releaseEntityAssetStorage(slot);
      actor.role = 255;
      actor.assetVariant = 255;
    }
  }

  return {
    game,
    image,
    trace,
    advance(frame) {
      tick = frame;
      game.background.worldColumn =
        Math.min(140, Math.floor(frame / 3)) + (scenario === 'wrapped-world' ? 256 : 0);

      if (frame % (scenario === 'backpressure' ? 37 : 11) === 0) {
        removeOpponents();
      }

      return game.stage.advanceEncounters();
    },
  };
}

for (const checkpoint of [0, 1]) {
  for (const scenario of ['ordinary', 'backpressure', 'allocation-results', 'wrapped-world']) {
    test(`Level One checkpoint ${checkpoint}: every update matches the frozen schedule under ${scenario}`, () => {
      const current = fixture(checkpoint, false, scenario);
      const previous = fixture(checkpoint, true, scenario);
      let finishedAt = null;
      let blocked = 0;

      for (let tick = 0; tick < 480; tick++) {
        const before = previous.advance(tick);
        const after = current.advance(tick);

        assert.equal(after.spawned, before.spawned, `tick ${tick}: spawn count`);
        assert.equal(after.yielded, before.yielded, `tick ${tick}: update boundary`);
        assert.deepEqual(current.trace, previous.trace, `tick ${tick}: exact allocation attempts`);
        assert.deepEqual(
          current.image.bytes,
          previous.image.bytes,
          `tick ${tick}: all projected game state, including original continuation correspondence`,
        );

        blocked += Number(current.trace.at(-1)?.available === false);

        if (current.game.stage.finished && finishedAt === null) {
          finishedAt = tick;
        }
      }

      assert.notEqual(finishedAt, null, 'The entire level schedule completes');
      assert.ok(blocked > 0, 'Blocked capacity is actually exercised');
      const commands = current.trace
        .filter((event) => event.kind === 'allocation')
        .map((event) => event.command);

      assert.ok(commands.includes(1));
      assert.ok(commands.includes(6));

      if (checkpoint === 0) {
        assert.ok(commands.includes(2));
        assert.equal(current.game.session.active.difficulty, 1);
      }
    });
  }
}

test('Level One scripts run code and retain original palette/layout values without importing the schedule graph', () => {
  const source = readFileSync('src/game/levels/level_one.ts', 'utf8');

  assert.doesNotMatch(source, /STAGE_STEPS|STAGE_SCRIPTS|stageStep\d|stage-scripts/);
  assert.match(source, /yield this\.spawnPlayer/);
  assert.match(source, /yield this\.absoluteProgressWait/);
  assert.deepEqual(LEVEL_ONE_DEFINITION, {
    id: 1,
    nextId: 2,
    timeLimitSeconds: 160,
    backgroundLayout: 0,
    colors: { primary: 12, secondary: 15, backdrop: 11 },
  });
});
