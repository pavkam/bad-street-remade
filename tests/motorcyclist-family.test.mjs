import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

// The poses and spawns of the motorcyclist family as the game reads them, in key order, pinned on the build before its files
// became one. What it does is pinned by its play: the lifecycles, yield sequences and recordings.
const PINNED = '8c9b39f20815e6a26f9a2e6ff5c1b7ffbd5c430b2d599d6fedfbd2bcbbe32aff';

test('the motorcyclist family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: { Motorcyclist: recordedSheet(actorPoses[ActorKind.Motorcyclist]) },
    spawns: { Motorcyclist: recordedSpawn(actorSpawns[SpawnPreset.Motorcyclist]) },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
