import assert from 'node:assert/strict';
import test from 'node:test';
import { fitViewport } from '../dist/game/rendering/viewport.js';
import { Screen } from '../dist/game/rendering/screen.js';

// The picture is 320 × 200 shown 4:3 (a pixel is 1.2 times as tall as wide), at the largest scale
// that fits.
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

test('the logical screen is the 320 × 200 picture with a 32-line status panel', () => {
  assert.deepEqual(
    [Screen.width, Screen.height, Screen.columns, Screen.tileColumns, Screen.tileRows],
    [320, 200, 160, 40, 25],
  );
  assert.deepEqual(Screen.hud, { left: 0, right: 160, top: 0, bottom: 32 });
  assert.deepEqual(Screen.street, { left: 0, right: 160, top: 32, bottom: 200 });
  assert.equal(Screen.streetFirstTile, 160);
  assert.equal(Screen.lastLine, 199);
});
