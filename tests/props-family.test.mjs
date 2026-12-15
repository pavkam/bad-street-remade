import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { legacyMoves } from './adapters/recorded/legacy-names.mjs';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { actorSpawns } from '../dist/game/actors/families.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';

// The props family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/props/ and was rebuilt as declarations.
const PINNED = 'ffe1c0d67cf5c42dde565e4beed5ef56af6f15318b002b023243d62575ceaab6';

test('the props family assembles to exactly the values it had as separate tables', async () => {
  const assembled = JSON.stringify({
    sheets: {
      SpeechBubble: recordedSheet(actorPoses[EntityKind.SpeechBubble]),
      FlyingHeart: recordedSheet(actorPoses[EntityKind.FlyingHeart]),
      InvisibleProjectile: recordedSheet(actorPoses[EntityKind.InvisibleProjectile]),
      Bomb: recordedSheet(actorPoses[EntityKind.Bomb]),
    },
    moves: Object.fromEntries([
      await legacyMoves('props/speech-bubble-moves'),
      await legacyMoves('props/thrown-object-moves'),
    ]),
    spawns: {
      SpeechBubble: recordedSpawn(actorSpawns[SpawnPreset.SpeechBubble]),
      FlyingHeart: recordedSpawn(actorSpawns[SpawnPreset.FlyingHeart]),
      InvisibleProjectile: recordedSpawn(actorSpawns[SpawnPreset.InvisibleProjectile]),
      Bomb: recordedSpawn(actorSpawns[SpawnPreset.Bomb]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
