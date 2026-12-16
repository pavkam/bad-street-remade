import { recordedStreet } from './adapters/recorded/recorded-streets.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { firstStreet } from '../dist/scenarios/street-one.js';
import { RECORDED_KINDS, RECORDED_PRESETS } from './adapters/recorded/kind-numbers.mjs';
import { FAMILIES } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { activeEncounter } from './adapters/engine-views.mjs';

test('stable kinds distinguish an actor identity from its original spawn presets', () => {
  assert.deepEqual(Object.values(EntityKind).sort(), [...RECORDED_KINDS].sort());
  assert.deepEqual(Object.values(SpawnPreset).sort(), [...RECORDED_PRESETS].sort());
  assert.equal(actorSpawns[SpawnPreset.MafiosoFromRight].role, EntityKind.Mafioso);
  assert.equal(actorSpawns[SpawnPreset.MafiosoFromLeft].role, EntityKind.Mafioso);
  assert.equal(actorSpawns[SpawnPreset.MafiosoFromRight].health, 3);
  assert.equal(actorSpawns[SpawnPreset.MafiosoFromLeft].health, 4);
  assert.equal(actorSpawns[SpawnPreset.GrannyFromRight].role, EntityKind.Granny);
  assert.equal(actorSpawns[SpawnPreset.GrannyFromLeft].role, EntityKind.Granny);
});

test('stage identities and reachable checkpoints select the authored street scenarios', () => {
  for (let variant = 1; variant <= 10; variant++) {
    const game = new GameComponents();

    game.session.active.streetId = variant;
    game.session.active.checkpoint = 0;
    game.stage.startActiveStreet();
    assert.equal(activeEncounter(game.stage).definition === firstStreet, variant === 1);
  }

  const game = new GameComponents();

  game.session.active.streetId = 1;
  game.session.active.checkpoint = 1;
  game.stage.startActiveStreet();
  assert.equal(activeEncounter(game.stage).entryCheckpoint, 'second-encounter');
  assert.equal(activeEncounter(game.stage).definition, firstStreet);
  game.session.active.checkpoint = 2;
  assert.throws(() => game.stage.startActiveStreet(), /Unsupported stage/);
  assert.equal(activeEncounter(game.stage), null);

  const custom = new GameComponents(undefined, { families: [...FAMILIES] });

  custom.session.active.streetId = 1;
  custom.stage.startActiveStreet();
  assert.ok(
    activeEncounter(custom.stage).definition === firstStreet,
    'Cloned shared definitions still select the authored schedule without a stage table',
  );
});

test('Street one scripts run code and retain original palette/layout values without importing the schedule graph', () => {
  const source = readFileSync('src/scenarios/street-one.ts', 'utf8');

  assert.doesNotMatch(source, /STAGE_STEPS|STAGE_SCRIPTS|stageStep\d|stage-scripts/);
  assert.match(source, /yield scene\.spawnPlayer/);
  assert.match(source, /yield scene\.waitPast\(landmarks\./);
  assert.deepEqual(recordedStreet(firstStreet), {
    id: 1,
    nextId: 2,
    timeLimitSeconds: 160,
    enemyReach: 27,
    fastMomentum: false,
    backgroundLayout: 0,
    colors: { primary: 12, secondary: 15, backdrop: 11 },
  });
});
