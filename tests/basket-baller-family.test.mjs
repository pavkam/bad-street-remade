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

// The basket-baller family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/basket-baller/ and was rebuilt as declarations.
const PINNED = '35fb3033431bf2821fd7283e83997204345245eb47cb6ea2993b40088f9da6e2';

test('the basket-baller family assembles to exactly the values it had as separate tables', async () => {
  const assembled = JSON.stringify({
    sheets: {
      BasketBaller: recordedSheet(actorPoses[EntityKind.BasketBaller]),
      Basketball: recordedSheet(actorPoses[EntityKind.Basketball]),
    },
    moves: Object.fromEntries([
      await legacyMoves('basket-baller/moves'),
      await legacyMoves('basket-baller/ball-moves'),
    ]),
    spawns: {
      BasketBaller: recordedSpawn(actorSpawns[SpawnPreset.BasketBaller]),
      Basketball: recordedSpawn(actorSpawns[SpawnPreset.Basketball]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
