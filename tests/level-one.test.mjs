import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn_presets.js';
import { LEVEL_ONE_DEFINITION, LevelOne } from '../dist/game/levels/level_one.js';
import { ENTITY_DESCRIPTORS } from '../dist/data/entities.js';
import { GAME_DEFINITIONS } from '../dist/data/definitions.js';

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
