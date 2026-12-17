import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { captureEntityPool } from './pins/entity-pool/entity-pool-capture.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of the pool a newly built game holds, field by field.
test('a new game holds its baseline pool', () => {
  const left = JSON.parse(
    readFileSync(new URL('./fixtures/entity-pool-start.json', import.meta.url)),
  );

  assert.deepEqual(captureEntityPool(), left);
});
