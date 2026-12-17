import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

// The poses and spawns of the fatty family as the game reads them, in key order, pinned on the build before its files
// became one. What it does is pinned by its play: the lifecycles, yield sequences and recordings.
const PINNED = 'b6b181fd49835f2dfa9e62ada3d9d108ed0bcf20bf2bd42aa69a46b4609adb9b';

test('the fatty family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: { Fatty: recordedSheet(actorPoses[ActorKind.Fatty]) },
    spawns: { Fatty: recordedSpawn(actorSpawns[SpawnPreset.Fatty]) },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
