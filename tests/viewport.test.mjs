import assert from 'node:assert/strict';
import test from 'node:test';
import { fitViewport } from '../dist/game/rendering/viewport.js';
import { Screen } from '../dist/game/rendering/screen.js';

// The picture is 320 × 200 shown 4:3 (a pixel is 1.2 times as tall as wide), so a scale of k is
// 320k × 240k device pixels. Integer mode only ever picks whole k; letterboxing centres the rest.
const cases = [
  ['exact fit at 3x', { width: 960, height: 720 }, 1, 'integer', 3, 960, 720, 0, 0],
  ['exact fit at 4x', { width: 1280, height: 960 }, 1, 'integer', 4, 1280, 960, 0, 0],
  [
    'integer rounds down, height limits',
    { width: 1000, height: 700 },
    1,
    'integer',
    2,
    640,
    480,
    180,
    110,
  ],
  [
    'fit uses the whole height',
    { width: 1000, height: 700 },
    1,
    'fit',
    700 / 240,
    933,
    700,
    33.5,
    0,
  ],
  [
    'integer in device pixels at ratio 2',
    { width: 1000, height: 700 },
    2,
    'integer',
    5,
    800,
    600,
    100,
    50,
  ],
  [
    'fit at ratio 2 rounds to a device pixel',
    { width: 1000, height: 700 },
    2,
    'fit',
    1400 / 240,
    933.5,
    700,
    33.25,
    0,
  ],
  [
    'a window under one device pixel per pixel shrinks',
    { width: 200, height: 100 },
    1,
    'integer',
    100 / 240,
    133,
    100,
    33.5,
    0,
  ],
  ['a nonsense ratio counts as 1', { width: 960, height: 720 }, 0, 'integer', 3, 960, 720, 0, 0],
  ['no room draws nothing', { width: 0, height: 0 }, 1, 'integer', 0, 0, 0, 0, 0],
];

for (const [name, area, ratio, mode, scale, width, height, offsetX, offsetY] of cases) {
  test(`viewport: ${name}`, () => {
    const fit = fitViewport(area, ratio, mode);

    assert.ok(Math.abs(fit.scale - scale) < 1e-9, `scale ${fit.scale}`);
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
