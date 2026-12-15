import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { actorSpawns } from '../dist/game/actors/families.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import * as moves0 from '../dist/game/actors/mafioso/moves.js';
import * as moves1 from '../dist/game/actors/mafioso/blade-moves.js';

// The mafioso family's authored values as its consumers see them, in key order. Pinned before the
// family moved into src/game/actors/mafioso/ and was rebuilt as declarations.
const PINNED = 'b2f044ea911174bbc325579fdfe44b45a7f743cc1ea28b65ebddd67ecab301f6';

test('the mafioso family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      Mafioso: actorPoses[EntityKind.Mafioso],
      MafiosoBlade: actorPoses[EntityKind.MafiosoBlade],
    },
    moves: {
      ...Object.fromEntries(Object.entries(moves0).filter(([name]) => name.endsWith('_MOVES'))),
      ...Object.fromEntries(Object.entries(moves1).filter(([name]) => name.endsWith('_MOVES'))),
    },
    spawns: {
      MafiosoFromRight: actorSpawns[SpawnPreset.MafiosoFromRight],
      MafiosoBlade: actorSpawns[SpawnPreset.MafiosoBlade],
      MafiosoFromLeft: actorSpawns[SpawnPreset.MafiosoFromLeft],
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
