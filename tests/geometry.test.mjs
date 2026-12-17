import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureGeometry } from './pins/geometry/geometry-capture.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of the reach tests, anchors, floor standing and the
// playfield's movement and projection over a fixed pseudo-random sequence of slot states.
test('geometry and movement decide as their baseline holds', () => {
  assert.deepEqual(
    captureGeometry(),
    JSON.parse(readFileSync('tests/fixtures/geometry.json', 'utf8')),
  );
});
