import { CGA_TILE_DITHER } from '../../../data/palettes.js';
import { requiredAt } from '../../encoding.js';
import type { VideoBuffers } from '../video-buffers.js';
import { renderTileRectangleLines } from './tile-lines.js';

import type { GameComponents } from '../../components.js';

/** A tile colour is a dither: each pixel is the pattern's entry for its column and line parity. */
function cgaTilePixel(color: number, line: number, pixel: number): number {
  const [even, odd] = requiredAt(CGA_TILE_DITHER, color);

  return requiredAt(line & 1 ? odd : even, pixel & 3);
}

/** The CGA profile's picture setup and tile walk: tile colours are drawn as their dither patterns. */
export class CgaRenderer {
  constructor(readonly game: GameComponents) {}
  initializeCgaVideoWorkBuffers(): void {
    this.game.renderer.profile = 'cga';
    this.game.renderer.backgroundSource = 'tiles';
  }

  /** Tile expansion, palette changes, and background caching. */
  renderCgaRectangleIntoWorkBuffer(buffers: VideoBuffers): void {
    renderTileRectangleLines(this.game, buffers, cgaTilePixel);
  }
}
