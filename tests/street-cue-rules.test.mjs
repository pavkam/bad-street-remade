import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { STREET_CUES } from './adapters/recorded/dos-street-cues.mjs';
import { originalPictureOf } from './adapters/original-artwork.mjs';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';

// The scenery checks are written as streets of checkpoints (src/world/street-cues.ts) and the
// columns are stated by each street (src/streets/street-*.ts). This digest was taken of the plain
// table they replaced (src/data/backgrounds.ts), in key order: one row per picture, each checkpoint
// with its first column, end column and checks.
// The first five streets are the five pictures in order.
const PICTURES = SHIPPED_STREETS.slice(0, 5);

function plainTable() {
  return PICTURES.map((street) =>
    STREET_CUES[originalPictureOf(street.panorama.name)].map((cues, index) => ({
      firstColumn: street.columnAt(street.checkpoints[index].at ?? 0),
      endColumn: street.columnAt(street.checkpoints[index].gate ?? 100),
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
