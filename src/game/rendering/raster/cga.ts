import { CGA_COLOR_LOOKUP } from '../../../data/palettes.js';
import {
  BYTE_MASK,
  HIGH_NIBBLE_MASK,
  LOW_NIBBLE_MASK,
  requiredAt,
  WORD_MASK,
} from '../../encoding.js';
import type { VideoBuffers } from '../video-buffers.js';

import type { GameComponents } from '../../components.js';

function read(buffer: Uint8Array, offset: number): number {
  return buffer[offset & WORD_MASK] ?? 0;
}

function write(buffer: Uint8Array, offset: number, value: number): void {
  buffer[offset & WORD_MASK] = value & BYTE_MASK;
}

/** CgaRenderer owns this subsystem's values and operations. */
export class CgaRenderer {
  constructor(readonly game: GameComponents) {}
  initializeCgaVideoWorkBuffers(): void {
    this.game.renderer.videoMode = 4;
    this.game.renderer.cacheMode = 0;

    for (let line = 0; line < 200; line++) {
      this.game.renderer.rowAddresses[line] = (line * 80) & 65535;
    }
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
    const mode = this.game.renderer.cacheMode;
    const lookup = (color: number): number => requiredAt(paletteTable, color);

    if (!(mode & 1)) {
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

    this.game.renderer.leftByteOffset = left & 65535;
    const right = (this.game.renderer.clipRight >>> 1) & 254;

    this.game.renderer.rectangleWords =
      ((((right - left) & WORD_MASK) >>> 1) + (this.game.renderer.clipRight & 3 ? 1 : 0)) & 65535;

    for (;;) {
      const line = this.game.renderer.clipTop;
      const destination = (requiredAt(this.game.renderer.rowAddresses, line) + left) & WORD_MASK;

      this.game.renderer.destinationRow = destination & 65535;

      if (mode !== 0) {
        for (let byte = 0; byte < width * 2; byte++) {
          write(buffers.work, destination + byte, read(buffers.underlay, destination + byte));
        }
      } else {
        const firstCell = this.game.renderer.firstTileColumn;
        const paletteRow = palettes + (line & 1 ? 160 : 0);
        const fourColor = Boolean(this.game.renderer.rendererFlags & 32);

        this.game.renderer.monoPalette = (line & 1 ? 4 : 0) & 65535;
        const cells = fourColor
          ? width || 65536
          : ((this.game.renderer.lastTileColumn - firstCell) & BYTE_MASK) + 1;

        for (let cell = 0; cell < cells; cell++) {
          const column = (firstCell + cell) & BYTE_MASK;
          const palette = paletteRow + cell * 4;
          let packed: number;
          let pixels: number;

          if (fourColor) {
            const tile =
              ((column * 8) & 0xff00) | (((column * 8) & BYTE_MASK) | this.game.renderer.tileLine);

            packed = this.game.renderer.readTilePattern(
              this.game.renderer.tilePixels + tile,
              this.game.renderer.patternBank,
            );
            pixels = this.expandFourColorTile(packed, palette);
          } else {
            const tile = requiredAt(
              this.game.renderer.primaryTiles,
              this.game.renderer.tileRow + column,
            );

            if (tile === 0) {
              pixels = requiredAt(this.game.renderer.palettes, palette) * 257;
            } else {
              const source = (this.game.renderer.tilePixels + tile * 8) & WORD_MASK;

              packed = this.game.renderer.readTilePattern(
                source + this.game.renderer.tileLine,
                this.game.renderer.patternBank,
              );
              pixels =
                packed === 0
                  ? requiredAt(this.game.renderer.palettes, palette) * 257
                  : requiredAt(this.game.renderer.tileColorModes, column) !== 0
                    ? this.expandFourColorTile(packed, palette)
                    : this.expandTwoColorTile(packed, palette);
            }
          }

          write(buffers.work, destination + cell * 2, pixels);
          write(buffers.work, destination + cell * 2 + 1, pixels >>> 8);
        }

        for (let byte = 0; byte < width * 2; byte++) {
          write(buffers.underlay, destination + byte, read(buffers.work, destination + byte));
        }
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

      if (mode & 1) {
        continue;
      }

      const firstCell = this.game.renderer.firstTileColumn;
      const colors = this.game.renderer.colorRow;

      this.game.renderer.colorRow = (colors + 40) & 65535;

      for (let cell = 0; cell < (width || 65536); cell++) {
        const column = firstCell + cell;
        const palette = palettes + cell * 4;
        const colorSource = colors + column;

        if (this.game.renderer.rendererFlags & 32) {
          const tileSource = this.game.renderer.tileRow - 40 + column;
          const next = requiredAt(this.game.renderer.primaryTiles, tileSource + 40);

          if (next !== requiredAt(this.game.renderer.primaryTiles, tileSource)) {
            for (const [offset, color] of [
              [1, next >>> 4],
              [2, next & LOW_NIBBLE_MASK],
            ] as const) {
              this.game.renderer.palettes[palette + offset] = lookup(color) & 255;
              this.game.renderer.palettes[palette + offset + 160] = lookup(color | 16) & 255;
            }
          }

          const nextColor = requiredAt(this.game.renderer.overlayTiles, colorSource + 40);

          if (nextColor !== requiredAt(this.game.renderer.overlayTiles, colorSource)) {
            this.game.renderer.palettes[palette + 3] = lookup(nextColor) & 255;
            this.game.renderer.palettes[palette + 163] = lookup(nextColor | 16) & 255;
          }
        } else {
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

      if (this.game.renderer.rendererFlags & 32) {
        this.game.renderer.tilePixels = (this.game.renderer.tilePixels + 320) & 65535;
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
        requiredAt(
          this.game.renderer.rowAddresses,
          ((this.game.renderer.clipTop * 2 + row * 2) & WORD_MASK) / 2,
        ) + left;

      for (let byte = 0; byte < words * 2; byte++) {
        write(buffers.video, destination + byte, read(buffers.work, source + byte));
      }

      destination = destination & 8192 ? (destination ^ 8192) + 80 : destination | 8192;
    }
  }
}
