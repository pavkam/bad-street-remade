import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureUiResidue } from './pins/ui-residue/ui-residue-capture.mjs';

test('audio priorities and cues, controls, player numbers, high-score entry and artwork are unchanged', async () => {
  assert.deepEqual(
    await captureUiResidue(),
    JSON.parse(readFileSync('tests/fixtures/ui-residue.json', 'utf8')),
  );
});
