import assert from 'node:assert/strict';
import test from 'node:test';
import { fitViewport } from '../dist/rendering/browser-presenter.js';

// The picture is shown 4:3, whatever pixels it has, at the largest scale that fits.
const cases = [
  // name, area, ratio, width, height
  ['exactly 4:3 at 3x', { width: 960, height: 720 }, 1, 960, 720],
  ['uses the whole height', { width: 1000, height: 700 }, 1, 933, 700],
  ['at ratio 2 rounds to a device pixel', { width: 1000, height: 700 }, 2, 933.5, 700],
  ['no room draws nothing', { width: 0, height: 0 }, 1, 0, 0],
];

for (const [name, area, ratio, width, height] of cases) {
  test(`viewport: ${name}`, () => {
    assert.deepEqual(fitViewport(area, ratio), { width, height });
  });
}
