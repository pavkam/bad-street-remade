import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { actorSpawns } from '../dist/game/actors/families.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import * as moves0 from '../dist/game/actors/basket-baller/moves.js';
import * as moves1 from '../dist/game/actors/basket-baller/ball-moves.js';

// The basket-baller family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/basket-baller/ and was rebuilt as declarations.
const PINNED = '35fb3033431bf2821fd7283e83997204345245eb47cb6ea2993b40088f9da6e2';

test('the basket-baller family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      BasketBaller: actorPoses[EntityKind.BasketBaller],
      Basketball: actorPoses[EntityKind.Basketball],
    },
    moves: {
      ...Object.fromEntries(Object.entries(moves0).filter(([name]) => name.endsWith('_MOVES'))),
      ...Object.fromEntries(Object.entries(moves1).filter(([name]) => name.endsWith('_MOVES'))),
    },
    spawns: {
      BasketBaller: actorSpawns[SpawnPreset.BasketBaller],
      Basketball: actorSpawns[SpawnPreset.Basketball],
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
