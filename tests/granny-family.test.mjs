import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { legacyMoves } from './adapters/recorded/legacy-names.mjs';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { actorSpawns } from '../dist/game/actors/families.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';

// The granny family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/granny/ and was rebuilt as declarations.
const PINNED = 'b5a8d3b0c6afeb65e5d0139212742c5c7a6d735fbcf297605ddb4d23982cd511';

test('the granny family assembles to exactly the values it had as separate tables', async () => {
  const assembled = JSON.stringify({
    sheets: {
      Granny: recordedSheet(actorPoses[EntityKind.Granny]),
      GrannyPurse: recordedSheet(actorPoses[EntityKind.GrannyPurse]),
    },
    moves: Object.fromEntries([await legacyMoves('granny/moves')]),
    spawns: {
      GrannyFromRight: recordedSpawn(actorSpawns[SpawnPreset.GrannyFromRight]),
      GrannyFromLeft: recordedSpawn(actorSpawns[SpawnPreset.GrannyFromLeft]),
      GrannyPurse: recordedSpawn(actorSpawns[SpawnPreset.GrannyPurse]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
