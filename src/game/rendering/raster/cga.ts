import { Ink } from './sprite-colours.js';
import { requiredAt } from '../../encoding.js';
import { checker, type Dither, ditherPixel, lines, solid } from './dither.js';
import type { VideoBuffers } from '../video-buffers.js';
import { renderTileRectangleLines } from './tile-lines.js';

import type { SceneRenderer } from '../scene/renderer.js';

/**
 * The CGA dither of each scene tile colour, by the colour's name; several colours share a pattern
 * (the odd-line half of a pattern is the same colour one step on in the DOS game's lookup table).
 */
const TILE_DITHER_BY_INK: Readonly<Record<keyof typeof Ink, Dither>> = {
  black: solid(0),
  white: solid(3),
  red: checker(0, 2),
  cyan: solid(1),
  magenta: lines([0, 1, 0, 1], [2, 0, 2, 0]), // different on each line
  green: solid(1),
  blue: solid(2),
  yellow: solid(3),
  lightRed: solid(1),
  brown: lines([2, 2, 2, 2], [0, 0, 0, 0]), // magenta lines over black ones
  lightRedAlt: checker(3, 2),
  darkGrey: solid(2),
  lightGrey: solid(1),
  lightGreen: checker(1, 3),
  lightBlue: checker(1, 3),
  lightCyan: solid(0),
};

/** The same patterns indexed by the tile colour (0 to 15). */
export const CGA_TILE_DITHER: readonly Dither[] = Object.entries(TILE_DITHER_BY_INK)
  .sort(([first], [second]) => Ink[first as keyof typeof Ink] - Ink[second as keyof typeof Ink])
  .map(([, dither]) => dither);

/** A tile colour is a dither: each pixel is the pattern's entry for its column and line parity. */
function cgaTilePixel(color: number, line: number, pixel: number): number {
  return ditherPixel(requiredAt(CGA_TILE_DITHER, color), line, pixel);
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
