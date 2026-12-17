import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

// The poses and spawns of the props family as the game reads them, in key order, pinned on the build before its files
// became one. What it does is pinned by its play: the lifecycles, yield sequences and recordings.
const PINNED = 'e1afc8dc8d2dc404a45adb43d82249c8d94a5c8d5e72a61d0a58a054186b6355';

test('the props family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      SpeechBubble: recordedSheet(actorPoses[ActorKind.SpeechBubble]),
      FlyingHeart: recordedSheet(actorPoses[ActorKind.FlyingHeart]),
      InvisibleProjectile: recordedSheet(actorPoses[ActorKind.InvisibleProjectile]),
      Bomb: recordedSheet(actorPoses[ActorKind.Bomb]),
    },
    spawns: {
      SpeechBubble: recordedSpawn(actorSpawns[SpawnPreset.SpeechBubble]),
      FlyingHeart: recordedSpawn(actorSpawns[SpawnPreset.FlyingHeart]),
      InvisibleProjectile: recordedSpawn(actorSpawns[SpawnPreset.InvisibleProjectile]),
      Bomb: recordedSpawn(actorSpawns[SpawnPreset.Bomb]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
