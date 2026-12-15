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

// The gorilla family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/gorilla/ and was rebuilt as declarations.
const PINNED = '697cdae2bd41f1209a6ff55dfe93e922c215a03298727a9bba7b0f271fed934f';

test('the gorilla family assembles to exactly the values it had as separate tables', async () => {
  const assembled = JSON.stringify({
    sheets: {
      Gorilla: recordedSheet(actorPoses[EntityKind.Gorilla]),
      GorillaAttack: recordedSheet(actorPoses[EntityKind.GorillaAttack]),
    },
    moves: Object.fromEntries([
      await legacyMoves('gorilla/moves'),
      await legacyMoves('gorilla/attack-moves'),
    ]),
    spawns: {
      GorillaAttack: recordedSpawn(actorSpawns[SpawnPreset.GorillaAttack]),
      Gorilla: recordedSpawn(actorSpawns[SpawnPreset.Gorilla]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
