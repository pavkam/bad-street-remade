import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { STREET_CUES } from './adapters/recorded/dos-street-cues.mjs';
import {
  BRICK_ROWHOUSES,
  BRICK_SHOPFRONTS,
  GREY_STOOPS,
  PARK_FENCE,
  POSTER_WALLS,
} from '../dist/scenarios/sceneries.js';
import { endColumnOf } from '../dist/game/streets/scenery.js';

// The scenery checks are written as streets of checkpoints (src/game/world/street-cues.ts) and the
// columns are stated by each street (src/scenarios/sceneries.ts). This digest was taken of the plain
// table they replaced (src/data/backgrounds.ts), in key order: one row per picture, each checkpoint
// with its first column, end column and checks.
const PICTURES = [GREY_STOOPS, BRICK_ROWHOUSES, PARK_FENCE, BRICK_SHOPFRONTS, POSTER_WALLS];

function plainTable() {
  return PICTURES.map((scenery) =>
    STREET_CUES[scenery.panorama].map((cues, index) => ({
      firstColumn: scenery.checkpoints[index].firstColumn,
      endColumn: endColumnOf(scenery, index),
      extraHitGroupsOnEntry: cues.extraHitGroupsOnEntry,
      extraHitGroupsByColumn: cues.extraHitGroupsByColumn,
    })),
  );
}

test('the street cue rules expand to the table that was authored as plain data', () => {
  assert.equal(
    createHash('sha256').update(JSON.stringify(plainTable())).digest('hex'),
    '47ab3aaee406b95ed9f86892cc072b31f4d3b7f7fe61218fe7204513dca32ce4',
  );
});
