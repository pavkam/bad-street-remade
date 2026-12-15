import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { actorSpawns } from '../dist/game/actors/families.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import * as moves0 from '../dist/game/actors/karate/moves.js';
import * as moves1 from '../dist/game/actors/karate/hands-moves.js';

// The karate family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/karate/ and was rebuilt as declarations.
const PINNED = '4caa77e73946836d25d030426d904c47ae51611c5d6f54908f8ac76ac7539d63';

test('the karate family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      KarateGuy: actorPoses[EntityKind.KarateGuy],
      KarateHands: actorPoses[EntityKind.KarateHands],
    },
    moves: {
      ...Object.fromEntries(Object.entries(moves0).filter(([name]) => name.endsWith('_MOVES'))),
      ...Object.fromEntries(Object.entries(moves1).filter(([name]) => name.endsWith('_MOVES'))),
    },
    spawns: {
      KarateGuy: actorSpawns[SpawnPreset.KarateGuy],
      KarateHands: actorSpawns[SpawnPreset.KarateHands],
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
