import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureAssetAllocation } from './pins/asset-allocation/asset-allocation-capture.mjs';

test('unit placement respects occupied space and the size of each arrival', () => {
  const expected = JSON.parse(readFileSync('tests/fixtures/asset-allocation.json', 'utf8'));

  assert.deepEqual(captureAssetAllocation(), expected);
});
