import assert from 'node:assert/strict';
import test from 'node:test';
import { StreetCamera } from '../dist/game/streets/street-camera.js';

// The camera column is a plain number: a street longer than the original's byte (255 columns) passes
// its landmarks in order and none comes back (docs/evidence/removed-actor-routines.md, "The camera column's wrap at 256").
test('a street of 300 columns and more passes its landmarks in order and keeps them passed', () => {
  const camera = new StreetCamera();
  const landmarks = [5, 100, 255, 256, 280, 299];
  const passedAt = new Map();

  for (let column = 0; column <= 300; column++) {
    camera.worldColumn = column;

    for (const landmark of landmarks) {
      const passed = camera.hasPassedColumn(landmark);

      if (passed && !passedAt.has(landmark)) {
        passedAt.set(landmark, column);
      }

      assert.equal(
        passed,
        column > landmark,
        `landmark ${String(landmark)} at column ${String(column)}`,
      );
    }
  }

  assert.deepEqual(
    landmarks.map((landmark) => passedAt.get(landmark)),
    landmarks.map((landmark) => landmark + 1),
  );
});
