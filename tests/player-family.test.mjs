import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { actorSpawns } from '../dist/game/actors/families.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import * as moves0 from '../dist/game/actors/player/moves.js';

// The player family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/player/ and was rebuilt as declarations.
const PINNED = '81b39707393b596f5bd228c25764720c0023f2a06a5e625a729dc540cbfe4d53';

test('the player family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: { Player: actorPoses[EntityKind.Player] },
    moves: {
      ...Object.fromEntries(Object.entries(moves0).filter(([name]) => name.endsWith('_MOVES'))),
    },
    spawns: { Player: actorSpawns[SpawnPreset.Player] },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
