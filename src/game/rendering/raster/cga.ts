import { CGA_COLOR_LOOKUP } from '../../../data/palettes.js';
import {
  BYTE_MASK,
  HIGH_NIBBLE_MASK,
  LOW_NIBBLE_MASK,
  requiredAt,
  WORD_MASK,
} from '../../encoding.js';
import type { VideoBuffers } from '../video-buffers.js';
import { CGA_WORK_ROWS, WorkRows } from '../work-rows.js';

import type { GameComponents } from '../../components.js';

function read(buffer: Uint8Array, offset: number): number {
  return buffer[offset & WORD_MASK] ?? 0;
}

function write(buffer: Uint8Array, offset: number, value: number): void {
  buffer[offset & WORD_MASK] = value & BYTE_MASK;
}

/** The cache keeps the last drawn background of every row so a repaint can restore it. */
function restoreFromCache(buffers: VideoBuffers, offset: number, count: number): void {
  for (let byte = 0; byte < count; byte++) {
    write(buffers.work, offset + byte, read(buffers.underlay, offset + byte));
  }
}

function rememberInCache(buffers: VideoBuffers, offset: number, count: number): void {
  for (let byte = 0; byte < count; byte++) {
    write(buffers.underlay, offset + byte, read(buffers.work, offset + byte));
  }
}

/** CgaRenderer owns this subsystem's values and operations. */
export class CgaRenderer {
  constructor(readonly game: GameComponents) {}
  initializeCgaVideoWorkBuffers(): void {
    this.game.renderer.videoMode = 4;
    this.game.renderer.backgroundSource = 'tiles';

    this.game.renderer.rows = new WorkRows(CGA_WORK_ROWS);
  }

  expandFourColorTile(packed: number, palette: number): number {
    const color = (index: number): number =>
      requiredAt(this.game.renderer.palettes, palette + index);

    if ((((packed << 2) | (packed >>> 6)) & BYTE_MASK) === packed) {
      const fill = color(packed & 3);

      return fill | (fill << 8);
    }

    const low =
      (color(packed >>> 6) & HIGH_NIBBLE_MASK) | (color((packed >>> 4) & 3) & LOW_NIBBLE_MASK);
    const high =
      (color((packed >>> 2) & 3) & HIGH_NIBBLE_MASK) | (color(packed & 3) & LOW_NIBBLE_MASK);

    return low | (high << 8);
  }

  expandTwoColorTile(packed: number, palette: number): number {
    const first = requiredAt(this.game.renderer.palettes, palette);
    const second = requiredAt(this.game.renderer.palettes, palette + 3);
    let result = first | (first << 8);

    if (first === second) {
      return result;
    }

    const replacement = second | (second << 8);

    for (let bit = 0; bit < 8; bit++) {
      if (packed & (1 << bit)) {
        const mask = (3 << ((bit * 2 + 8) & LOW_NIBBLE_MASK)) & WORD_MASK;

        result = (result & ~mask) | (replacement & mask);
      }
    }

    return result;
  }

  /** 9782: original packed tile expansion, palette changes, and background caching. */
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
        this.game.renderer.palettes[palettes + index + 160] = lookup(color | 16) & 255;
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

    const left = (this.game.renderer.clipLeft >>> 1) & 254;

    const right = (this.game.renderer.clipRight >>> 1) & 254;

    this.game.renderer.rectangleWords =
      ((((right - left) & WORD_MASK) >>> 1) + (this.game.renderer.clipRight & 3 ? 1 : 0)) & 65535;

    for (;;) {
      const line = this.game.renderer.clipTop;
      const destination = (this.game.renderer.rows.offsetOf(line) + left) & WORD_MASK;

      this.game.renderer.destinationRow = destination & 65535;

      if (fromCache) {
        restoreFromCache(buffers, destination, width * 2);
      } else {
        const firstCell = this.game.renderer.firstTileColumn;
        const paletteRow = palettes + (line & 1 ? 160 : 0);

        for (let cell = 0; cell < width; cell++) {
          const column = (firstCell + cell) & BYTE_MASK;
          const palette = paletteRow + cell * 4;
          const glyph = requiredAt(
            this.game.renderer.primaryTiles,
            this.game.renderer.tileRow + column,
          );
          const mask =
            glyph === 0 ? 0 : this.game.renderer.readGlyphRow(glyph, this.game.renderer.tileLine);
          const pixels =
            mask === 0
              ? requiredAt(this.game.renderer.palettes, palette) * 257
              : requiredAt(this.game.renderer.tileColorModes, column) !== 0
                ? this.expandFourColorTile(mask, palette)
                : this.expandTwoColorTile(mask, palette);

          write(buffers.work, destination + cell * 2, pixels);
          write(buffers.work, destination + cell * 2 + 1, pixels >>> 8);
        }

        rememberInCache(buffers, destination, width * 2);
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
          this.game.renderer.palettes[palette + 163] = lookup(color | 16) & 255;
        }
      }
    }
  }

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
      const source =
        this.game.renderer.rows.offsetOf(
          ((this.game.renderer.clipTop * 2 + row * 2) & WORD_MASK) / 2,
        ) + left;

      for (let byte = 0; byte < words * 2; byte++) {
        write(buffers.video, destination + byte, read(buffers.work, source + byte));
      }

      destination = destination & 8192 ? (destination ^ 8192) + 80 : destination | 8192;
    }
  }
}
