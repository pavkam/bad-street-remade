import { CGA_TILE_DITHER } from '../../../data/palettes.js';
import { LOW_NIBBLE_MASK, requiredAt, toByte } from '../../encoding.js';
import { copyPixels } from '../pixels.js';
import { lineOffset, type VideoBuffers } from '../video-buffers.js';
import { TileGrid } from '../video-format.js';

import type { GameComponents } from '../../components.js';

const TILE_WIDTH = TileGrid.PixelTileWidth;

/** CgaRenderer owns this subsystem's values and operations. */
export class CgaRenderer {
  constructor(readonly game: GameComponents) {}
  initializeCgaVideoWorkBuffers(): void {
    this.game.renderer.profile = 'cga';
    this.game.renderer.backgroundSource = 'tiles';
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
    oddLine: boolean,
  ): void {
    const { palettes } = this.game.renderer;
    const background = requiredAt(palettes, palette);
    const foreground = requiredAt(palettes, palette + 3);

    for (let pixel = 0; pixel < TILE_WIDTH; pixel++) {
      let color = background;

      if (mask !== 0) {
        if (fourColors) {
          color = requiredAt(palettes, palette + ((mask >>> (6 - (pixel >> 1) * 2)) & 3));
        } else if (mask & (0x80 >>> pixel)) {
          color = foreground;
        }
      }

      destination[offset + pixel] = requiredAt(
        requiredAt(requiredAt(CGA_TILE_DITHER, color), oddLine ? 1 : 0),
        pixel & 3,
      );
    }
  }

  /** Tile expansion, palette changes, and background caching. */
  renderCgaRectangleIntoWorkBuffer(buffers: VideoBuffers): void {
    const width = this.game.renderer.rectangleWidth;
    const palettes = this.game.renderer.paletteRow;
    const fromCache = this.game.renderer.backgroundSource === 'cache';

    // The rectangle starts on an even pair of columns.
    const left = (this.game.renderer.clipLeft >>> 2) * TILE_WIDTH;

    for (;;) {
      const line = this.game.renderer.clipTop;
      const destination = lineOffset(line) + left;

      if (fromCache) {
        this.game.renderer.restoreBackgroundLine(buffers, line, left, width * TILE_WIDTH);
      } else {
        const firstCell = this.game.renderer.firstTileColumn;

        for (let cell = 0; cell < width; cell++) {
          const column = toByte(firstCell + cell);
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
            palettes + cell * 4,
            requiredAt(this.game.renderer.tileColorModes, column) !== 0,
            (line & 1) !== 0,
          );
        }

        copyPixels(buffers.work, buffers.underlay, destination, destination, width * TILE_WIDTH);
      }

      const nextLine = line + 1;

      if (nextLine >= this.game.renderer.clipBottom) {
        return;
      }

      this.game.renderer.clipTop = nextLine;
      this.game.renderer.tileLine = nextLine & 7;

      if (nextLine & 7) {
        continue;
      }

      this.game.renderer.tileRow += TileGrid.Columns;

      if (fromCache) {
        continue;
      }

      const firstCell = this.game.renderer.firstTileColumn;
      const colors = this.game.renderer.colorRow;

      this.game.renderer.colorRow = colors + TileGrid.Columns;

      for (let cell = 0; cell < width; cell++) {
        const column = firstCell + cell;
        const palette = palettes + cell * 4;
        const colorSource = colors + column;

        const nextColor = requiredAt(
          this.game.renderer.overlayTiles,
          colorSource + TileGrid.Columns,
        );

        if (nextColor !== requiredAt(this.game.renderer.overlayTiles, colorSource)) {
          const special = ((this.game.renderer.rendererPhaseAndFlags & 16) >>> 1) & nextColor;

          this.game.renderer.tileColorModes[column] = special;
          const color = nextColor & (special ^ LOW_NIBBLE_MASK);

          this.game.renderer.palettes[palette + 3] = color;
        }
      }
    }
  }
}
