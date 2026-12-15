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

// The fatty family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/fatty/ and was rebuilt as declarations.
const PINNED = '178cf4b41fda7cc0f0ed4193064595184b6d13d3eddf1b32b6d35582e9082cc4';

test('the fatty family assembles to exactly the values it had as separate tables', async () => {
  const assembled = JSON.stringify({
    sheets: { Fatty: recordedSheet(actorPoses[EntityKind.Fatty]) },
    moves: Object.fromEntries([await legacyMoves('fatty/moves')]),
    spawns: { Fatty: recordedSpawn(actorSpawns[SpawnPreset.Fatty]) },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
