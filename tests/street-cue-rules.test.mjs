import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { STREET_CUES } from '../dist/game/world/street-cues.js';

// The scenery checks are written as streets of checkpoints (src/game/world/street-cues.ts). This
// digest was taken of the plain table they replaced (src/data/backgrounds.ts), in key order.
test('the street cue rules expand to the table that was authored as plain data', () => {
  assert.equal(
    createHash('sha256').update(JSON.stringify(STREET_CUES)).digest('hex'),
    '47ab3aaee406b95ed9f86892cc072b31f4d3b7f7fe61218fe7204513dca32ce4',
  );
});
