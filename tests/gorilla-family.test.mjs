import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { actorSpawns } from '../dist/game/actors/families.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import * as moves0 from '../dist/game/actors/gorilla/moves.js';
import * as moves1 from '../dist/game/actors/gorilla/attack-moves.js';

// The gorilla family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/gorilla/ and was rebuilt as declarations.
const PINNED = '697cdae2bd41f1209a6ff55dfe93e922c215a03298727a9bba7b0f271fed934f';

test('the gorilla family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      Gorilla: actorPoses[EntityKind.Gorilla],
      GorillaAttack: actorPoses[EntityKind.GorillaAttack],
    },
    moves: {
      ...Object.fromEntries(Object.entries(moves0).filter(([name]) => name.endsWith('_MOVES'))),
      ...Object.fromEntries(Object.entries(moves1).filter(([name]) => name.endsWith('_MOVES'))),
    },
    spawns: {
      GorillaAttack: actorSpawns[SpawnPreset.GorillaAttack],
      Gorilla: actorSpawns[SpawnPreset.Gorilla],
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
