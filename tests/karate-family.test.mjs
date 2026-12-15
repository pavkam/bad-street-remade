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

// The karate family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/karate/ and was rebuilt as declarations.
const PINNED = '4caa77e73946836d25d030426d904c47ae51611c5d6f54908f8ac76ac7539d63';

test('the karate family assembles to exactly the values it had as separate tables', async () => {
  const assembled = JSON.stringify({
    sheets: {
      KarateGuy: recordedSheet(actorPoses[EntityKind.KarateGuy]),
      KarateHands: recordedSheet(actorPoses[EntityKind.KarateHands]),
    },
    moves: Object.fromEntries([
      await legacyMoves('karate/moves'),
      await legacyMoves('karate/hands-moves'),
    ]),
    spawns: {
      KarateGuy: recordedSpawn(actorSpawns[SpawnPreset.KarateGuy]),
      KarateHands: recordedSpawn(actorSpawns[SpawnPreset.KarateHands]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
