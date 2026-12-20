import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { captureEntityPool } from './pins/entity-pool/entity-pool-capture.mjs';

test('a fresh playfield has the expected initial roster and counters', () => {
  const left = JSON.parse(
    readFileSync(new URL('./fixtures/entity-pool-start.json', import.meta.url)),
  );

  assert.deepEqual(captureEntityPool(), left);
});
