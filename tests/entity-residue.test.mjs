import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureEntityResidue } from './pins/entity-residue/entity-residue-capture.mjs';

test('starting units retain their expected state after a street reset', () => {
  assert.deepEqual(
    captureEntityResidue(),
    JSON.parse(readFileSync('tests/fixtures/entity-residue.json', 'utf8')),
  );
});
