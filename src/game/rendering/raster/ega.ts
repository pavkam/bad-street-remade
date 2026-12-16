import { requiredAt } from '../../encoding.js';
import { EGA_SPRITE_INKS } from './sprite-colours.js';

import { spanPictureLine, type SpriteSpan, type SpriteSpanLayout } from '../sprites/spans.js';
import type { SceneRenderer } from '../scene/renderer.js';
import type { TileRectangle } from '../tiles.js';
import { lineOffset, type VideoBuffers } from '../video-buffers.js';
import { fillPixels } from '../pixels.js';
import { renderTileRectangleLines, type TilePixel } from './tile-lines.js';

/** An EGA tile colour is its own ink. */
const egaTilePixel: TilePixel = (color) => color;

/** The EGA profile's picture setup, tile walk (a tile colour is its own palette index) and sprite ink spans. */
export class EgaRenderer {
  constructor(private readonly renderer: SceneRenderer) {}

  /** Select the EGA profile and start the work rows at their unscrolled positions. */
  initializeEgaVideoWorkBuffers(buffers: VideoBuffers): void {
    this.renderer.profile = 'ega';
    buffers.work.fill(0);
    buffers.underlay.fill(0);
    buffers.video.fill(0);
  }

  /** Expand tile data directly into the work rows and into the underlay beside them. */
  renderEgaRectangleIntoWorkBuffer(buffers: VideoBuffers, area: TileRectangle): void {
    renderTileRectangleLines(this.renderer, buffers, egaTilePixel, area);
  }

  /** Fill each clipped span with the EGA colour of its palette index. */
  drawEgaSpans(surface: Uint8Array, spans: readonly SpriteSpan[], layout: SpriteSpanLayout): void {
    for (const span of spans) {
      const color = requiredAt(EGA_SPRITE_INKS, span.paletteIndex);
      const length = span.rightPixel - span.leftPixel;

      for (let row = 0; row < layout.rowCount; row++) {
        fillPixels(
          surface,
          lineOffset(spanPictureLine(layout, row)) + span.leftPixel,
          length,
          color,
        );
      }
    }
  }
}
