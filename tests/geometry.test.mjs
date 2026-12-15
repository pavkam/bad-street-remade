import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureGeometry } from './pins/geometry/geometry-capture.mjs';

test('entity geometry, movement and render geometry decisions are unchanged', () => {
  assert.deepEqual(
    captureGeometry(),
    JSON.parse(readFileSync('tests/fixtures/geometry.json', 'utf8')),
  );
});
