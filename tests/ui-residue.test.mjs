import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { priorityRanks } from './adapters/priority-ranks.mjs';
import { captureUiResidue } from './pins/ui-residue/ui-residue-capture.mjs';

// The pinned priorities are numbers; only their order is compared (priority-ranks.mjs).
const withRankedPriorities = (residue) => ({
  ...residue,
  audio: { ...residue.audio, priorities: priorityRanks(residue.audio.priorities) },
});

test('sound cues, street progression and initials agree with the rule tables', async () => {
  assert.deepEqual(
    withRankedPriorities(await captureUiResidue()),
    withRankedPriorities(JSON.parse(readFileSync('tests/fixtures/ui-residue.json', 'utf8'))),
  );
});
