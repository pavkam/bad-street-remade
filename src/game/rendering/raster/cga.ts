import { CgaInk } from '../cga-ink.js';
import { Ink } from './sprite-colours.js';
import { requiredAt } from '../../encoding.js';
import { checker, type Dither, ditherPixel, lines, solid } from './dither.js';
import type { VideoBuffers } from '../video-buffers.js';
import { renderTileRectangleLines } from './tile-lines.js';

import type { SceneRenderer } from '../scene/renderer.js';
import type { TileRectangle } from '../tiles.js';

/**
 * The CGA dither of each scene tile colour, by the colour's name; several colours share a pattern
 * (the odd-line half of a pattern is at colour + 16 in the DOS game's table).
 */
const TILE_DITHER_BY_INK: Readonly<Record<keyof typeof Ink, Dither>> = {
  black: solid(CgaInk.black),
  white: solid(CgaInk.white),
  red: checker(CgaInk.black, CgaInk.magenta),
  cyan: solid(CgaInk.cyan),
  magenta: lines(
    [CgaInk.black, CgaInk.cyan, CgaInk.black, CgaInk.cyan],
    [CgaInk.magenta, CgaInk.black, CgaInk.magenta, CgaInk.black],
  ), // different on each line
  green: solid(CgaInk.cyan),
  blue: solid(CgaInk.magenta),
  yellow: solid(CgaInk.white),
  lightRed: solid(CgaInk.cyan),
  brown: lines(
    [CgaInk.magenta, CgaInk.magenta, CgaInk.magenta, CgaInk.magenta],
    [CgaInk.black, CgaInk.black, CgaInk.black, CgaInk.black],
  ), // magenta lines over black ones
  lightRedAlt: checker(CgaInk.white, CgaInk.magenta),
  darkGrey: solid(CgaInk.magenta),
  lightGrey: solid(CgaInk.cyan),
  lightGreen: checker(CgaInk.cyan, CgaInk.white),
  lightBlue: checker(CgaInk.cyan, CgaInk.white),
  lightCyan: solid(CgaInk.black),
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
  }

  /** Tile expansion and palette changes. */
  renderCgaRectangleIntoWorkBuffer(buffers: VideoBuffers, area: TileRectangle): void {
    renderTileRectangleLines(this.renderer, buffers, cgaTilePixel, area);
  }
}
