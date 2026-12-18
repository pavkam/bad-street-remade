import assert from 'node:assert/strict';
import { BrowserGame } from '../../dist/page/browser-game.js';

// Use the shipped presenter. Node supplies the DOM endpoints and receives the
// same ImageData as Canvas2D; it never interprets the video layout or palette.
export function replayCanvas(onFrame) {
  globalThis.window ??= new EventTarget();
  globalThis.ImageData ??= class {
    constructor(data, width, height) {
      Object.assign(this, { data, width, height });
    }
  };
  const canvas = new EventTarget();
  const context = {
    putImageData(image, x, y) {
      assert.deepEqual([x, y, image.width, image.height], [0, 0, canvas.width, canvas.height]);
      onFrame(image);
    },
  };

  canvas.getContext = () => context;

  return new BrowserGame({ canvas, start: new EventTarget() });
}
