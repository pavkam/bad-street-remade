import assert from 'node:assert/strict';
import test from 'node:test';
import { fitViewport } from '../dist/game/rendering/viewport.js';
import { Screen } from '../dist/game/rendering/screen.js';

// The picture is 320 × 200 shown 4:3 (a pixel is 1.2 times as tall as wide), at the largest scale
// that fits; letterboxing centres whatever is left.
const cases = [
  // name, area, ratio, scale, scaleY, width, height, offsetX, offsetY
  ['exactly 4:3 at 3x', { width: 960, height: 720 }, 1, 3, 3.6, 960, 720, 0, 0],
  [
    'uses the whole height',
    { width: 1000, height: 700 },
    1,
    700 / 240,
    (700 / 240) * 1.2,
    933,
    700,
    33.5,
    0,
  ],
  [
    'at ratio 2 rounds to a device pixel',
    { width: 1000, height: 700 },
    2,
    1400 / 240,
    (1400 / 240) * 1.2,
    933.5,
    700,
    33.25,
    0,
  ],
  ['no room draws nothing', { width: 0, height: 0 }, 1, 0, 0, 0, 0, 0, 0],
];

for (const [name, area, ratio, scale, scaleY, width, height, offsetX, offsetY] of cases) {
  test(`viewport: ${name}`, () => {
    const fit = fitViewport(area, ratio);

    assert.ok(Math.abs(fit.scale - scale) < 1e-9, `scale ${fit.scale}`);
    assert.ok(Math.abs(fit.scaleY - scaleY) < 1e-9, `scaleY ${fit.scaleY}`);
    assert.deepEqual(
      [fit.width, fit.height, fit.offsetX, fit.offsetY],
      [width, height, offsetX, offsetY],
    );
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
