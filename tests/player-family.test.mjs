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

// The player family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/player/ and was rebuilt as declarations.
const PINNED = '81b39707393b596f5bd228c25764720c0023f2a06a5e625a729dc540cbfe4d53';

test('the player family assembles to exactly the values it had as separate tables', async () => {
  const assembled = JSON.stringify({
    sheets: { Player: recordedSheet(actorPoses[EntityKind.Player]) },
    moves: Object.fromEntries([await legacyMoves('player/moves')]),
    spawns: { Player: recordedSpawn(actorSpawns[SpawnPreset.Player]) },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
