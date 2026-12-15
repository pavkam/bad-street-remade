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

// The mafioso family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/mafioso/ and was rebuilt as declarations.
const PINNED = 'b2f044ea911174bbc325579fdfe44b45a7f743cc1ea28b65ebddd67ecab301f6';

test('the mafioso family assembles to exactly the values it had as separate tables', async () => {
  const assembled = JSON.stringify({
    sheets: {
      Mafioso: recordedSheet(actorPoses[EntityKind.Mafioso]),
      MafiosoBlade: recordedSheet(actorPoses[EntityKind.MafiosoBlade]),
    },
    moves: Object.fromEntries([
      await legacyMoves('mafioso/moves'),
      await legacyMoves('mafioso/blade-moves'),
    ]),
    spawns: {
      MafiosoFromRight: recordedSpawn(actorSpawns[SpawnPreset.MafiosoFromRight]),
      MafiosoBlade: recordedSpawn(actorSpawns[SpawnPreset.MafiosoBlade]),
      MafiosoFromLeft: recordedSpawn(actorSpawns[SpawnPreset.MafiosoFromLeft]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
