import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { RECORDED_HALF } from './graphics.mjs';
import { priorityRanks } from './adapters/priority-ranks.mjs';
import { captureUiResidue } from './pins/ui-residue/ui-residue-capture.mjs';

// The pinned priorities are the original's numbers; only their order is compared (priority-ranks.mjs).
// The title picture is pinned for both graphics modes; the game has the one now, the EGA half.
const withRankedPriorities = (residue) => ({
  ...residue,
  audio: { ...residue.audio, priorities: priorityRanks(residue.audio.priorities) },
  artwork: {
    ...residue.artwork,
    title: { [RECORDED_HALF]: residue.artwork.title[RECORDED_HALF] },
  },
});

test('audio priorities and cues, controls, player numbers, high-score entry and artwork are unchanged', async () => {
  assert.deepEqual(
    withRankedPriorities(await captureUiResidue()),
    withRankedPriorities(JSON.parse(readFileSync('tests/fixtures/ui-residue.json', 'utf8'))),
  );
});
