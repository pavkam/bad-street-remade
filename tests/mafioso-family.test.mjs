import { recordedSpawn } from './adapters/recorded/recorded-spawns.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { recordedSheet } from './adapters/recorded/recorded-selectors.mjs';
import { actorPoses } from '../dist/game/actors/families.js';
import { actorSpawns } from './adapters/shipped.mjs';
import { ActorKind } from '../dist/game/actors/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

// The poses and spawns of the mafioso family as the game reads them, in key order, pinned on the build before its files
// became one. What it does is pinned by its play: the lifecycles, yield sequences and recordings.
const PINNED = '71b9c0fbaac7cc311ffeaf831dcfde1ecffe376c1d3ea5619bcefba6cb9d8de2';

test('the mafioso family assembles to exactly the values it had as separate tables', () => {
  const assembled = JSON.stringify({
    sheets: {
      Mafioso: recordedSheet(actorPoses[ActorKind.Mafioso]),
      MafiosoBlade: recordedSheet(actorPoses[ActorKind.MafiosoBlade]),
    },
    spawns: {
      MafiosoFromRight: recordedSpawn(actorSpawns[SpawnPreset.MafiosoFromRight]),
      MafiosoBlade: recordedSpawn(actorSpawns[SpawnPreset.MafiosoBlade]),
      MafiosoFromLeft: recordedSpawn(actorSpawns[SpawnPreset.MafiosoFromLeft]),
    },
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), PINNED);
});
