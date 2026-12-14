import { EGA_SPRITE_COLORS } from '../../../data/palettes.js';
import { BYTE_MASK, LOW_NIBBLE_MASK, requiredAt, WORD_MASK } from '../../encoding.js';

import type { SpriteSpan, SpriteSpanLayout } from '../sprites/spans.js';
import type { GameComponents } from '../../components.js';
import type { VideoBuffers } from '../video-buffers.js';
import { EGA_WORK_ROWS, WorkRows } from '../work-rows.js';
import { EgaLayout, TileGrid, VideoMode } from '../video-format.js';

const TILE_WIDTH = TileGrid.PixelTileWidth;

/** Copy a run of pixels; the ranges never overlap. */
export function copyPixels(
  source: Uint8Array,
  destination: Uint8Array,
  sourceOffset: number,
  destinationOffset: number,
  count: number,
): void {
  destination.set(source.subarray(sourceOffset, sourceOffset + count), destinationOffset);
}

function fillPixels(surface: Uint8Array, offset: number, count: number, color: number): void {
  surface.fill(color & LOW_NIBBLE_MASK, offset, offset + count);
}

/** Four colours: each pair of pixels takes the colour its two-bit field selects. */
function paintFourColorTile(
  palettes: readonly number[],
  destination: Uint8Array,
  offset: number,
  packed: number,
  palette: number,
): void {
  for (let pair = 0; pair < TILE_WIDTH / 2; pair++) {
    const color =
      requiredAt(palettes, palette + ((packed >>> ((3 - pair) * 2)) & 3)) & LOW_NIBBLE_MASK;

    destination[offset + pair * 2] = color;
    destination[offset + pair * 2 + 1] = color;
  }
}

/** Two colours: the background everywhere, the foreground where the glyph row has a set bit. */
function paintTwoColorTile(
  palettes: readonly number[],
  destination: Uint8Array,
  offset: number,
  packed: number,
  palette: number,
): void {
  fillPixels(destination, offset, TILE_WIDTH, requiredAt(palettes, palette));

  const foreground = requiredAt(palettes, palette + 3) & LOW_NIBBLE_MASK;

  for (let pixel = 0; pixel < TILE_WIDTH; pixel++) {
    if (packed & (0x80 >>> pixel)) {
      destination[offset + pixel] = foreground;
    }
  }
}

/** EgaRenderer owns this subsystem's values and operations. */
export class EgaRenderer {
  constructor(readonly game: GameComponents) {}
  /** A162: select mode 0Dh and start the work rows at their unscrolled positions. */
  initializeEgaVideoWorkBuffers(buffers: VideoBuffers): void {
    this.game.renderer.videoMode = VideoMode.Ega & 255;
    buffers.work.fill(0);
    buffers.underlay.fill(0);
    buffers.video.fill(0);

    this.game.renderer.rows = new WorkRows(EGA_WORK_ROWS);
  }

  /** A201: expand tile data directly into the work rows and remember it in the background cache. */
  renderEgaRectangleIntoWorkBuffer(buffers: VideoBuffers): void {
    const left = (this.game.renderer.clipLeft >>> 2) * TILE_WIDTH;
    let line = this.game.renderer.clipTop;

    for (;;) {
      const destination = this.game.renderer.rows.offsetOf(line) + left;
      const width = this.game.renderer.rectangleWidth * TILE_WIDTH;

      if (this.game.renderer.backgroundSource === 'cache') {
        copyPixels(buffers.underlay, buffers.work, destination, destination, width);
      } else {
        const first = this.game.renderer.firstTileColumn;
        const cells = ((this.game.renderer.lastTileColumn - first) & BYTE_MASK) + 1;
        const palettes = this.game.renderer.paletteRow;

        for (let cell = 0; cell < cells; cell++) {
          const column = (first + cell) & BYTE_MASK;
          const palette = (palettes + cell * 4) & WORD_MASK;
          const target = destination + cell * TILE_WIDTH;
          const glyph = requiredAt(
            this.game.renderer.primaryTiles,
            this.game.renderer.tileRow + column,
          );
          const packed =
            glyph === 0 ? 0 : this.game.renderer.readGlyphRow(glyph, this.game.renderer.tileLine);
          const useFourColors = requiredAt(this.game.renderer.tileColorModes, column) !== 0;

          if (packed === 0) {
            fillPixels(
              buffers.work,
              target,
              TILE_WIDTH,
              requiredAt(this.game.renderer.palettes, palette),
            );
          } else if (useFourColors) {
            paintFourColorTile(this.game.renderer.palettes, buffers.work, target, packed, palette);
          } else {
            paintTwoColorTile(this.game.renderer.palettes, buffers.work, target, packed, palette);
          }
        }

        copyPixels(buffers.work, buffers.underlay, destination, destination, width);
      }

      const next = (line + 1) & BYTE_MASK;

      if (next >= this.game.renderer.clipBottom) {
        return;
      }

      line = next;
      this.game.renderer.clipTop = next & 255;
      this.game.renderer.tileLine = next & 7 & 255;

      if (next & 7) {
        continue;
      }

      this.game.renderer.tileRow = (this.game.renderer.tileRow + 40) & 65535;

      if (this.game.renderer.backgroundSource === 'cache') {
        continue;
      }

      const first = this.game.renderer.firstTileColumn;
      const colors = this.game.renderer.colorRow;
      const palettes = this.game.renderer.paletteRow;

      this.game.renderer.colorRow = (colors + 40) & 65535;

      for (let cell = 0; cell < (this.game.renderer.rectangleWidth || 65536); cell++) {
        const column = first + cell;
        const palette = palettes + cell * 4;
        const source = colors + column;

        const color = requiredAt(this.game.renderer.overlayTiles, source + 40);

        if (color !== requiredAt(this.game.renderer.overlayTiles, source)) {
          const special = ((this.game.renderer.rendererPhaseAndFlags & 16) >>> 1) & color;

          this.game.renderer.tileColorModes[column] = special & 255;
          this.game.renderer.palettes[palette + 3] = color & (special ^ LOW_NIBBLE_MASK) & 255;
        }
      }
    }
  }

  /** A486: copy work rows into their visible positions, optionally displaced for a shake. */
  copyEgaRectangleToVideo(buffers: VideoBuffers, verticalOffset: number): void {
    const left = (this.game.renderer.clipLeft >>> 2) * TILE_WIDTH;
    const width =
      (((this.game.renderer.clipRight >>> 2) -
        (this.game.renderer.clipLeft >>> 2) +
        (this.game.renderer.clipRight & 3 ? 1 : 0)) &
        WORD_MASK) *
      TILE_WIDTH;
    const rows = (this.game.renderer.clipBottom - this.game.renderer.clipTop) & BYTE_MASK || 65536;

    for (let row = 0; row < rows; row++) {
      const source = this.game.renderer.rows.offsetOf(this.game.renderer.clipTop + row) + left;
      const destination =
        ((verticalOffset + this.game.renderer.clipTop) & BYTE_MASK) * EgaLayout.Width +
        row * EgaLayout.Width +
        left;

      copyPixels(buffers.work, buffers.video, source, destination, width);
    }
  }

  /** 9583: fill each clipped span with the original EGA colour for its palette index. */
  drawEgaSpans(surface: Uint8Array, spans: readonly SpriteSpan[], layout: SpriteSpanLayout): void {
    const count = layout.rowCount & WORD_MASK;
    const rows = count > 0 && count < 0x8000 ? count : 1;

    for (const span of spans) {
      const color = requiredAt(EGA_SPRITE_COLORS, span.paletteIndex & 63);
      const length = span.rightPixel - span.leftPixel;

      for (let row = 0; row < rows; row++) {
        const line = (row === 0 ? 199 : 200) - layout.bottomLine;

        fillPixels(surface, this.game.renderer.rows.offsetOf(line) + span.leftPixel, length, color);
      }
    }
  }

  /** 816A: scroll by one tile and compact the cached row that would run off the buffer. */
  scrollEgaWorkBufferRows(buffers: VideoBuffers): void {
    this.game.renderer.rows.scroll((from, to, units) => {
      copyPixels(buffers.work, buffers.work, from, to, units);
      copyPixels(buffers.underlay, buffers.underlay, from, to, units);
    });
  }
}
