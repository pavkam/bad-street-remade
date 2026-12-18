import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureEntityResidue } from './pins/entity-residue/entity-residue-capture.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of who is in the street at the start and of the rules
// of coming in, leaving, timing out and counting.
test('the units of the street start and keep their rules as their baseline holds', () => {
  assert.deepEqual(
    captureEntityResidue(),
    JSON.parse(readFileSync('tests/fixtures/entity-residue.json', 'utf8')),
  );
});
