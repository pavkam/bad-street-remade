import assert from 'node:assert/strict';
import test from 'node:test';
import { DisplayAspectRatio } from '../dist/geometry.js';
import { browserRenderer } from '../dist/rendering/browser-renderer.js';

// The picture is shown 4:3, whatever pixels it has, at the largest scale that fits.
const cases = [
  // name, area, ratio, width, height
  ['exactly 4:3 at 3x', { width: 960, height: 720 }, 1, 960, 720],
  ['uses the whole height', { width: 1000, height: 700 }, 1, 933, 700],
  ['at ratio 2 rounds to a device pixel', { width: 500, height: 350 }, 2, 466.5, 350],
  ['no room draws nothing', { width: 0, height: 0 }, 1, 0, 0],
];

for (const [name, area, ratio, width, height] of cases) {
  test(`viewport: ${name}`, (t) => {
    const { style, renderer } = viewport(t, area, ratio);

    assert.deepEqual(
      renderer.resolution,
      width ? { width: width * ratio, height: height * ratio } : undefined,
    );
    assert.deepEqual(style, { width: `${width}px`, height: `${height}px` });
  });
}

test('high density enlarges the display without making the CPU repaint millions of pixels', (t) => {
  const { style, renderer, stage, window } = viewport(t, { width: 1920, height: 1440 }, 2);

  assert.deepEqual(style, { width: '1920px', height: '1440px' });
  assert.deepEqual(renderer.resolution, { width: 960, height: 720 });
  stage.clientWidth = 400;
  window.dispatchEvent(new Event('resize'));
  assert.deepEqual(renderer.resolution, { width: 800, height: 600 });
});

test('the renderer uses the display proportions supplied by the page', (t) => {
  const { style } = viewport(t, { width: 800, height: 600 }, 1, { width: 16, height: 9 });

  assert.deepEqual(style, { width: '800px', height: '450px' });
});

test('a resize updates the canvas until the renderer is released', (t) => {
  const { style, stage, window, controller } = viewport(t, { width: 800, height: 600 }, 1);

  stage.clientWidth = 400;
  window.dispatchEvent(new Event('resize'));
  assert.deepEqual(style, { width: '400px', height: '300px' });
  controller.abort();
  stage.clientWidth = 800;
  window.dispatchEvent(new Event('resize'));
  assert.equal(style.width, '400px');
});

/** Give the real renderer a stage and observe the CSS size it assigns to the canvas. */
function viewport(t, { width, height }, devicePixelRatio, aspect = DisplayAspectRatio) {
  const controller = new AbortController();
  const window = Object.assign(new EventTarget(), { devicePixelRatio });
  const stage = { clientWidth: width, clientHeight: height };
  const style = {};
  const canvas = { parentElement: stage, style, getContext: () => ({ putImageData() {} }) };

  globalThis.window = window;
  t.after(() => {
    controller.abort();
    delete globalThis.window;
  });
  const renderer = browserRenderer(canvas, aspect, controller.signal);

  return { style, stage, window, controller, renderer };
}
