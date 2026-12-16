import assert from 'node:assert/strict';
import test from 'node:test';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { RECORDED_KINDS, RECORDED_PRESETS } from './adapters/recorded/kind-numbers.mjs';
import { actorSpawns } from './adapters/shipped.mjs';

test('stable kinds distinguish an actor identity from its original spawn presets', () => {
  // Every kind and preset of the original is still there under its name; the game may have more.
  assert.deepEqual(
    RECORDED_KINDS.filter((kind) => !Object.values(EntityKind).includes(kind)),
    [],
  );
  assert.deepEqual(
    RECORDED_PRESETS.filter((preset) => !Object.values(SpawnPreset).includes(preset)),
    [],
  );
  assert.equal(actorSpawns[SpawnPreset.MafiosoFromRight].role, EntityKind.Mafioso);
  assert.equal(actorSpawns[SpawnPreset.MafiosoFromLeft].role, EntityKind.Mafioso);
  assert.equal(actorSpawns[SpawnPreset.MafiosoFromRight].health, 3);
  assert.equal(actorSpawns[SpawnPreset.MafiosoFromLeft].health, 4);
  assert.equal(actorSpawns[SpawnPreset.GrannyFromRight].role, EntityKind.Granny);
  assert.equal(actorSpawns[SpawnPreset.GrannyFromLeft].role, EntityKind.Granny);
});
