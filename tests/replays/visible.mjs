import assert from 'node:assert/strict';
import { browserRenderer } from '../../dist/rendering/browser-renderer.js';
import { DisplayAspectRatio } from '../../dist/geometry.js';

// Use the shipped renderer. Node supplies the DOM endpoints and receives the
// same ImageData as Canvas2D; it never interprets the video layout or palette.
export function replayCanvas(onFrame) {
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

  return browserRenderer(canvas, DisplayAspectRatio, new AbortController().signal);
}
