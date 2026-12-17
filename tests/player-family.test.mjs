import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

// The poses and spawns of the player family as the game reads them, in key order, pinned on the build before its moves
// were written where they are played. What it does is pinned by its play: the lifecycles, yield sequences and recordings.
const PINNED = '41582567402f4eb3d6c7231c41d15452725dff2fd8d462f8faca0d7301fb198e';

test('the player family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: { Player: recordedSheet(actorPoses[ActorKind.Player]) },
    spawns: { Player: recordedSpawn(actorSpawns[SpawnPreset.Player]) },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
