import { requiredAt } from '../../encoding.js';
import { checker, type Dither, DITHER_COLUMN_MASK, lines, solid } from './dither.js';
import type { VideoBuffers } from '../video-buffers.js';
import { renderTileRectangleLines } from './tile-lines.js';

import type { SceneRenderer } from '../scene/renderer.js';

/**
 * The CGA dither of each scene tile colour (0 to 15). The original's lookup had the odd-line half
 * as colour + 16; several colours share a pattern, as the original's did.
 */
export const CGA_TILE_DITHER: readonly Dither[] = [
  solid(0), // 0
  solid(3), // 1
  checker(0, 2), // 2
  solid(1), // 3
  lines([0, 1, 0, 1], [2, 0, 2, 0]), // 4: different on each line
  solid(1), // 5
  solid(2), // 6
  solid(3), // 7
  solid(1), // 8
  lines([2, 2, 2, 2], [0, 0, 0, 0]), // 9: magenta lines over black ones
  checker(3, 2), // 10
  solid(2), // 11
  solid(1), // 12
  checker(1, 3), // 13
  checker(1, 3), // 14
  solid(0), // 15
];

/** A tile colour is a dither: each pixel is the pattern's entry for its column and line parity. */
function cgaTilePixel(color: number, line: number, pixel: number): number {
  const [even, odd] = requiredAt(CGA_TILE_DITHER, color);

  return requiredAt(line & 1 ? odd : even, pixel & DITHER_COLUMN_MASK);
}

/** The CGA profile's picture setup and tile walk: tile colours are drawn as their dither patterns. */
export class CgaRenderer {
  constructor(private readonly renderer: SceneRenderer) {}

  initializeCgaVideoWorkBuffers(): void {
    this.renderer.profile = 'cga';
    this.renderer.backgroundSource = 'tiles';
  }

  /** Tile expansion, palette changes, and background caching. */
  renderCgaRectangleIntoWorkBuffer(buffers: VideoBuffers): void {
    renderTileRectangleLines(this.renderer, buffers, cgaTilePixel);
  }
}
