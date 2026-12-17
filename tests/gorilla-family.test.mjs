import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

// The poses and spawns of the gorilla family as the game reads them, in key order, pinned on the build before its files
// became one. What it does is pinned by its play: the lifecycles, yield sequences and recordings.
const PINNED = '8def424b218277f0f5b925d1954fd2ae53a74c1bf91e8ee26e4846a5d59b7369';

test('the gorilla family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      Gorilla: recordedSheet(actorPoses[ActorKind.Gorilla]),
      GorillaAttack: recordedSheet(actorPoses[ActorKind.GorillaAttack]),
    },
    spawns: {
      GorillaAttack: recordedSpawn(actorSpawns[SpawnPreset.GorillaAttack]),
      Gorilla: recordedSpawn(actorSpawns[SpawnPreset.Gorilla]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
