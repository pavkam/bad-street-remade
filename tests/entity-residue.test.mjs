import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureEntityResidue } from './pins/entity-residue/entity-residue-capture.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of the slot pool's start and its slot, timeout and
// counting rules.
test('the slot pool starts and keeps its rules as its baseline holds', () => {
  assert.deepEqual(
    captureEntityResidue(),
    JSON.parse(readFileSync('tests/fixtures/entity-residue.json', 'utf8')),
  );
});
