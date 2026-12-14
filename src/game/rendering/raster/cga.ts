import { CGA_COLOR_LOOKUP } from '../../../data/palettes.js';
import { BYTE_MASK, LOW_NIBBLE_MASK, requiredAt, WORD_MASK } from '../../encoding.js';
import { copyPixels } from '../pixels.js';
import type { VideoBuffers } from '../video-buffers.js';
import { TileGrid } from '../video-format.js';
import { WORK_ROWS, WorkRows } from '../work-rows.js';
import { ditherPixel } from './cga-spans.js';

import type { GameComponents } from '../../components.js';

const TILE_WIDTH = TileGrid.PixelTileWidth;
/** Each colour in a tile's palette has a second dither pattern for the odd lines. */
const ODD_LINE_PALETTE = 160;

/** CgaRenderer owns this subsystem's values and operations. */
export class CgaRenderer {
  constructor(readonly game: GameComponents) {}
  initializeCgaVideoWorkBuffers(): void {
    this.game.renderer.videoMode = 4;
    this.game.renderer.backgroundSource = 'tiles';

    this.game.renderer.rows = new WorkRows(WORK_ROWS);
  }

  /**
   * One line of a tile as eight pixels. A tile's colours are dither patterns, so each pixel is
   * the pattern's field for its own column. The glyph row picks the colour: with four colours
   * each pixel pair takes the colour its two-bit field names; with two, a set bit (leftmost
   * first) takes the foreground and the rest the background.
   */
  private paintTileLine(
    destination: Uint8Array,
    offset: number,
    mask: number,
    palette: number,
    fourColors: boolean,
  ): void {
    const { palettes } = this.game.renderer;
    const background = requiredAt(palettes, palette);
    const foreground = requiredAt(palettes, palette + 3);

    for (let pixel = 0; pixel < TILE_WIDTH; pixel++) {
      let pattern = background;

      if (mask !== 0) {
        if (fourColors) {
          pattern = requiredAt(palettes, palette + ((mask >>> (6 - (pixel >> 1) * 2)) & 3));
        } else if (mask & (0x80 >>> pixel)) {
          pattern = foreground;
        }
      }

      destination[offset + pixel] = ditherPixel(pattern, pixel);
    }
  }

  /** 9782: tile expansion, palette changes, and background caching. */
  renderCgaRectangleIntoWorkBuffer(
    buffers: VideoBuffers,
    paletteTable: readonly number[] = CGA_COLOR_LOOKUP,
  ): void {
    const width = this.game.renderer.rectangleWidth;
    const palettes = this.game.renderer.paletteRow;
    const fromCache = this.game.renderer.backgroundSource === 'cache';
    const lookup = (color: number): number => requiredAt(paletteTable, color);

    if (!fromCache) {
      const bytes = (width * 4) & WORD_MASK;

      for (let index = 0; index < (bytes || 65536); index++) {
        const color = requiredAt(this.game.renderer.palettes, palettes + index);

        this.game.renderer.palettes[palettes + index] = lookup(color) & 255;
        this.game.renderer.palettes[palettes + index + ODD_LINE_PALETTE] = lookup(color | 16) & 255;
      }
    }

    {
      const color = requiredAt(this.game.renderer.monoColors, 0);

      this.game.renderer.monoColors[0] = lookup(color) & 255;
      this.game.renderer.monoColors[4] = lookup(color | 16) & 255;
    }

    {
      const color = requiredAt(this.game.renderer.monoColors, 2);

      this.game.renderer.monoColors[2] = lookup(color) & 255;
      this.game.renderer.monoColors[6] = lookup(color | 16) & 255;
    }

    // The rectangle starts on an even pair of columns.
    const left = ((this.game.renderer.clipLeft >>> 1) & 254) * 4;

    for (;;) {
      const line = this.game.renderer.clipTop;
      const destination = this.game.renderer.rows.offsetOf(line) + left;

      if (fromCache) {
        copyPixels(buffers.underlay, buffers.work, destination, destination, width * TILE_WIDTH);
      } else {
        const firstCell = this.game.renderer.firstTileColumn;
        const paletteRow = palettes + (line & 1 ? ODD_LINE_PALETTE : 0);

        for (let cell = 0; cell < width; cell++) {
          const column = (firstCell + cell) & BYTE_MASK;
          const glyph = requiredAt(
            this.game.renderer.primaryTiles,
            this.game.renderer.tileRow + column,
          );
          const mask =
            glyph === 0 ? 0 : this.game.renderer.readGlyphRow(glyph, this.game.renderer.tileLine);

          this.paintTileLine(
            buffers.work,
            destination + cell * TILE_WIDTH,
            mask,
            paletteRow + cell * 4,
            requiredAt(this.game.renderer.tileColorModes, column) !== 0,
          );
        }

        copyPixels(buffers.work, buffers.underlay, destination, destination, width * TILE_WIDTH);
      }

      const nextLine = (line + 1) & BYTE_MASK;

      if (nextLine >= this.game.renderer.clipBottom) {
        return;
      }

      this.game.renderer.clipTop = nextLine & 255;
      this.game.renderer.tileLine = nextLine & 7 & 255;

      if (nextLine & 7) {
        continue;
      }

      this.game.renderer.tileRow = (this.game.renderer.tileRow + 40) & 65535;

      if (fromCache) {
        continue;
      }

      const firstCell = this.game.renderer.firstTileColumn;
      const colors = this.game.renderer.colorRow;

      this.game.renderer.colorRow = (colors + 40) & 65535;

      for (let cell = 0; cell < (width || 65536); cell++) {
        const column = firstCell + cell;
        const palette = palettes + cell * 4;
        const colorSource = colors + column;

        const nextColor = requiredAt(this.game.renderer.overlayTiles, colorSource + 40);

        if (nextColor !== requiredAt(this.game.renderer.overlayTiles, colorSource)) {
          const special = ((this.game.renderer.rendererPhaseAndFlags & 16) >>> 1) & nextColor;

          this.game.renderer.tileColorModes[column] = special & 255;
          const color = nextColor & (special ^ LOW_NIBBLE_MASK);

          this.game.renderer.palettes[palette + 3] = lookup(color) & 255;
          this.game.renderer.palettes[palette + 3 + ODD_LINE_PALETTE] = lookup(color | 16) & 255;
        }
      }
    }
  }

  /** Copy work rows into the interleaved video banks, optionally displaced for a shake. */
  copyCgaRectangleToVideo(buffers: VideoBuffers, verticalOffset: number): void {
    const left = (this.game.renderer.clipLeft >>> 1) & 254;
    const right = (this.game.renderer.clipRight >>> 1) & 254;
    const words = (((right - left) & WORD_MASK) >>> 1) + (this.game.renderer.clipRight & 3 ? 1 : 0);
    let destination =
      (this.game.renderer.clipTop >>> 1) * 80 +
      (this.game.renderer.clipTop & 1 ? 8192 : 0) +
      left +
      ((verticalOffset & BYTE_MASK) >>> 1) * 80;
    const rows = (this.game.renderer.clipBottom - this.game.renderer.clipTop) & BYTE_MASK || 65536;

    for (let row = 0; row < rows; row++) {
      const source = this.game.renderer.rows.offsetOf(this.game.renderer.clipTop + row) + left * 4;

      // Four work pixels pack into a video byte, leftmost in the top bits.
      for (let byte = 0; byte < words * 2; byte++) {
        const pixel = source + byte * 4;

        buffers.video[(destination + byte) & WORD_MASK] =
          (requiredAt(buffers.work, pixel) << 6) |
          (requiredAt(buffers.work, pixel + 1) << 4) |
          (requiredAt(buffers.work, pixel + 2) << 2) |
          requiredAt(buffers.work, pixel + 3);
      }

      destination = destination & 8192 ? (destination ^ 8192) + 80 : destination | 8192;
    }
  }
}
