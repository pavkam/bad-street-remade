import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

// The poses and spawns of the granny family as the game reads them, in key order, pinned on the build before its files
// became one. What it does is pinned by its play: the lifecycles, yield sequences and recordings.
const PINNED = '4ff4f1cf0d69623dccbcdc796646ecf0fe444f6d8742222cec118f3fcf33a3a4';

test('the granny family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      Granny: recordedSheet(actorPoses[ActorKind.Granny]),
      GrannyPurse: recordedSheet(actorPoses[ActorKind.GrannyPurse]),
    },
    spawns: {
      GrannyFromRight: recordedSpawn(actorSpawns[SpawnPreset.GrannyFromRight]),
      GrannyFromLeft: recordedSpawn(actorSpawns[SpawnPreset.GrannyFromLeft]),
      GrannyPurse: recordedSpawn(actorSpawns[SpawnPreset.GrannyPurse]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
