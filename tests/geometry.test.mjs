import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureGeometry } from './pins/geometry/geometry-capture.mjs';

test('reach, floor contact, anchors and movement agree with the geometry table', () => {
  assert.deepEqual(
    captureGeometry(),
    JSON.parse(readFileSync('tests/fixtures/geometry.json', 'utf8')),
  );
});
