import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

// The poses and spawns of the scalper family as the game reads them, in key order, pinned on the build before its files
// became one. What it does is pinned by its play: the lifecycles, yield sequences and recordings.
const PINNED = '90790c1227c8c8eedff2ae4f1cf6a4f8171a858632f444981039da4ee086682f';

test('the scalper family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      Scalper: recordedSheet(actorPoses[ActorKind.Scalper]),
      InvisibleScalper: recordedSheet(actorPoses[ActorKind.InvisibleScalper]),
    },
    spawns: {
      InvisibleScalper: recordedSpawn(actorSpawns[SpawnPreset.InvisibleScalper]),
      Scalper: recordedSpawn(actorSpawns[SpawnPreset.Scalper]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
