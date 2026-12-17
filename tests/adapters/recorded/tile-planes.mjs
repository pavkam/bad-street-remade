// The recordings held the scene's tiles as two planes of 1024 cells (glyph and ink) on the renderer.
// The game keeps none (the picture is painted from records, #1188); importing this adapter gives every
// screen the planes again, empty, for the recorded writers in this folder to fill.
import { Compositor } from '../../../dist/rendering/compositor.js';

const PLANE_CELLS = 1024;

for (const name of ['primaryTiles', 'overlayTiles']) {
  Object.defineProperty(Compositor.prototype, name, {
    configurable: true,
    get() {
      const plane = new Uint8Array(PLANE_CELLS);

      Object.defineProperty(this, name, { value: plane, writable: true, enumerable: false });

      return plane;
    },
  });
}
