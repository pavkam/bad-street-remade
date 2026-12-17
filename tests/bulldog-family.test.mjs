import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { actorPoses } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';

// The bulldog's poses and spawn as the game reads them, in key order, pinned on the build before its files
// became one (48cd85b9). What it does is pinned by its play: the lifecycles, yield sequences and recordings.
const PINNED = '0de88dd794740b8e2cfff87db76afc0c9228d4f266df85e22fd151300dfd314e';

test('the bulldog family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheet: recordedSheet(actorPoses[ActorKind.Bulldog]),
    spawn: recordedSpawn(actorSpawns[SpawnPreset.Bulldog]),
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
