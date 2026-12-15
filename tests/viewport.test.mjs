import assert from 'node:assert/strict';
import test from 'node:test';
import { fitViewport } from '../dist/game/rendering/viewport.js';
import { Screen } from '../dist/game/rendering/screen.js';

// The picture is 320 × 200 shown 4:3 (a pixel is 1.2 times as tall as wide). Fit mode (the
// default) is exactly 4:3. Integer mode gives each picture pixel a whole number of device pixels
// across and lines down, the fitting pair nearest 1.2 (the larger on ties). Letterboxing centres
// whatever is left.
const cases = [
  // name, area, ratio, mode, scale, scaleY, width, height, offsetX, offsetY
  ['fit: exactly 4:3 at 3x', { width: 960, height: 720 }, 1, 'fit', 3, 3.6, 960, 720, 0, 0],
  [
    'fit uses the whole height',
    { width: 1000, height: 700 },
    1,
    'fit',
    700 / 240,
    (700 / 240) * 1.2,
    933,
    700,
    33.5,
    0,
  ],
  [
    'fit at ratio 2 rounds to a device pixel',
    { width: 1000, height: 700 },
    2,
    'fit',
    1400 / 240,
    (1400 / 240) * 1.2,
    933.5,
    700,
    33.25,
    0,
  ],
  [
    'default mode is fit',
    { width: 1000, height: 700 },
    1,
    undefined,
    700 / 240,
    (700 / 240) * 1.2,
    933,
    700,
    33.5,
    0,
  ],
  [
    'integer: ties at 1.0 go to the larger, 3x3',
    { width: 960, height: 720 },
    1,
    'integer',
    3,
    3,
    960,
    600,
    0,
    60,
  ],
  [
    'integer: 3 across, 4 down is nearer than 4x4',
    { width: 1280, height: 960 },
    1,
    'integer',
    3,
    4,
    960,
    800,
    160,
    80,
  ],
  [
    'integer: 4 across, 5 down',
    { width: 1600, height: 1000 },
    1,
    'integer',
    4,
    5,
    1280,
    1000,
    160,
    0,
  ],
  [
    'integer: height limits to 3x3',
    { width: 1000, height: 700 },
    1,
    'integer',
    3,
    3,
    960,
    600,
    20,
    50,
  ],
  [
    'integer: exactly 5 across, 6 down in a big window',
    { width: 1920, height: 1440 },
    1,
    'integer',
    5,
    6,
    1600,
    1200,
    160,
    120,
  ],
  [
    'integer in device pixels at ratio 2',
    { width: 1000, height: 700 },
    2,
    'integer',
    5,
    6,
    800,
    600,
    100,
    50,
  ],
  [
    'integer under one device pixel per pixel falls back to fit',
    { width: 200, height: 100 },
    1,
    'integer',
    100 / 240,
    (100 / 240) * 1.2,
    133,
    100,
    33.5,
    0,
  ],
  [
    'a nonsense ratio counts as 1',
    { width: 960, height: 720 },
    0,
    'integer',
    3,
    3,
    960,
    600,
    0,
    60,
  ],
  ['no room draws nothing', { width: 0, height: 0 }, 1, 'integer', 0, 0, 0, 0, 0, 0],
];

for (const [name, area, ratio, mode, scale, scaleY, width, height, offsetX, offsetY] of cases) {
  test(`viewport: ${name}`, () => {
    const fit = fitViewport(area, ratio, mode);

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
