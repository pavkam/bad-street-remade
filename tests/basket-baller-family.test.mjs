import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

// The poses and spawns of the basket-baller family as the game reads them, in key order, pinned on the build before its files
// became one. What it does is pinned by its play: the lifecycles, yield sequences and recordings.
const PINNED = '423abca2e2d8cf8a951a1d840daa44a7c60245455765a39efa16714de806606b';

test('the basket-baller family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      BasketBaller: recordedSheet(actorPoses[ActorKind.BasketBaller]),
      Basketball: recordedSheet(actorPoses[ActorKind.Basketball]),
    },
    spawns: {
      BasketBaller: recordedSpawn(actorSpawns[SpawnPreset.BasketBaller]),
      Basketball: recordedSpawn(actorSpawns[SpawnPreset.Basketball]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
