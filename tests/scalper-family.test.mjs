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

// The scalper family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/scalper/ and was rebuilt as declarations.
const PINNED = 'a6eeb061d1fa5aa552679c06c859a389309e8fc49bb48ee81a493fdce8cac81f';

test('the scalper family assembles to exactly the values it had as separate tables', async () => {
  const assembled = JSON.stringify({
    sheets: {
      Scalper: recordedSheet(actorPoses[EntityKind.Scalper]),
      InvisibleScalper: recordedSheet(actorPoses[EntityKind.InvisibleScalper]),
    },
    moves: Object.fromEntries([await legacyMoves('scalper/moves')]),
    spawns: {
      InvisibleScalper: recordedSpawn(actorSpawns[SpawnPreset.InvisibleScalper]),
      Scalper: recordedSpawn(actorSpawns[SpawnPreset.Scalper]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
