import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureEntityResidue } from './pins/entity-residue/entity-residue-capture.mjs';

test('entity pool start state, sprite channels and pool rules are unchanged', () => {
  assert.deepEqual(
    captureEntityResidue(),
    JSON.parse(readFileSync('tests/fixtures/entity-residue.json', 'utf8')),
  );
});
