import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureAssetAllocation } from './pins/asset-allocation/asset-allocation-capture.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of every decision of the street's room for unit pictures.
test('the room for unit pictures decides as its baseline holds', () => {
  const expected = JSON.parse(readFileSync('tests/fixtures/asset-allocation.json', 'utf8'));

  assert.deepEqual(captureAssetAllocation(), expected);
});
