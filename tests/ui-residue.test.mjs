import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { priorityRanks } from './adapters/priority-ranks.mjs';
import { captureUiResidue } from './pins/ui-residue/ui-residue-capture.mjs';

// The pinned priorities are the original's numbers; only their order is compared (priority-ranks.mjs).
const withRankedPriorities = (residue) => ({
  ...residue,
  audio: { ...residue.audio, priorities: priorityRanks(residue.audio.priorities) },
});

// The baseline (tools/baseline/write-baseline.mjs) of the sound cues, the streets walked from the first and
// the high-score entry.
test('the sound cues, the streets walked and the high-score entry keep their baseline', async () => {
  assert.deepEqual(
    withRankedPriorities(await captureUiResidue()),
    withRankedPriorities(JSON.parse(readFileSync('tests/fixtures/ui-residue.json', 'utf8'))),
  );
});
