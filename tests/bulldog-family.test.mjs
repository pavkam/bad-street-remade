import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { actorSpawns } from '../dist/game/actors/families.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { legacyMoves } from './adapters/recorded/legacy-names.mjs';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';

// The bulldog's authored values as its consumers see them, in key order. Pinned before the family
// moved into src/game/actors/bulldog/ and rebuilt as declarations; the values must not change.
const PINNED = 'c9311cd9c788cdd90658a41fd8e43e28719fdd5055f810ab30edf14cf8e06c29';

test('the bulldog family assembles to exactly the values it had as separate tables', async () => {
  const assembled = JSON.stringify({
    sheet: recordedSheet(actorPoses[EntityKind.Bulldog]),
    moves: (await legacyMoves('bulldog/moves'))[1],
    spawn: recordedSpawn(actorSpawns[SpawnPreset.Bulldog]),
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
