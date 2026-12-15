import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { actorSpawns } from '../dist/game/actors/families.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import * as moves0 from '../dist/game/actors/motorcyclist/moves.js';

// The motorcyclist family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/motorcyclist/ and was rebuilt as declarations.
const PINNED = '57d4ec36d22ff1964b1b429d47530feb69f01d7b25c02b38df26992b29a0c13c';

test('the motorcyclist family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: { Motorcyclist: actorPoses[EntityKind.Motorcyclist] },
    moves: {
      ...Object.fromEntries(Object.entries(moves0).filter(([name]) => name.endsWith('_MOVES'))),
    },
    spawns: { Motorcyclist: actorSpawns[SpawnPreset.Motorcyclist] },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
