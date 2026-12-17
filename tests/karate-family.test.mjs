import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

// The poses and spawns of the karate family as the game reads them, in key order, pinned on the build before its files
// became one. What it does is pinned by its play: the lifecycles, yield sequences and recordings.
const PINNED = '084c964f1aa0da36a013b9f5ddbeba2fc7b9cf563f9c4ac388871cee76769f1d';

test('the karate family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      KarateGuy: recordedSheet(actorPoses[ActorKind.KarateGuy]),
      KarateHands: recordedSheet(actorPoses[ActorKind.KarateHands]),
    },
    spawns: {
      KarateGuy: recordedSpawn(actorSpawns[SpawnPreset.KarateGuy]),
      KarateHands: recordedSpawn(actorSpawns[SpawnPreset.KarateHands]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
