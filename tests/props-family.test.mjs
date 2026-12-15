import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { actorSpawns } from '../dist/game/actors/families.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import * as moves0 from '../dist/game/actors/props/speech-bubble-moves.js';
import * as moves1 from '../dist/game/actors/props/thrown-object-moves.js';

// The props family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/props/ and was rebuilt as declarations.
const PINNED = 'ffe1c0d67cf5c42dde565e4beed5ef56af6f15318b002b023243d62575ceaab6';

test('the props family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      SpeechBubble: actorPoses[EntityKind.SpeechBubble],
      FlyingHeart: actorPoses[EntityKind.FlyingHeart],
      InvisibleProjectile: actorPoses[EntityKind.InvisibleProjectile],
      Bomb: actorPoses[EntityKind.Bomb],
    },
    moves: {
      ...Object.fromEntries(Object.entries(moves0).filter(([name]) => name.endsWith('_MOVES'))),
      ...Object.fromEntries(Object.entries(moves1).filter(([name]) => name.endsWith('_MOVES'))),
    },
    spawns: {
      SpeechBubble: actorSpawns[SpawnPreset.SpeechBubble],
      FlyingHeart: actorSpawns[SpawnPreset.FlyingHeart],
      InvisibleProjectile: actorSpawns[SpawnPreset.InvisibleProjectile],
      Bomb: actorSpawns[SpawnPreset.Bomb],
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
