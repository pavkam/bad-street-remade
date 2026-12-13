import { EGA_SPRITE_COLORS, SPAN_EDGE_MASKS } from '../../../data/palettes.js';
import { BYTE_MASK, LOW_NIBBLE_MASK, requiredAt, WORD_MASK } from '../../encoding.js';

import type { SpriteSpan, SpriteSpanLayout } from '../sprites/spans.js';
import type { GameComponents } from '../../components.js';
import type { VideoBuffers } from '../video-buffers.js';
import { EgaLayout, VideoMode } from '../video-format.js';

function paintByte(surface: Uint8Array, offset: number, color: number, mask = BYTE_MASK): void {
  const first = (offset & WORD_MASK) * EgaLayout.PixelsPerByte;

  for (let pixel = 0; pixel < EgaLayout.PixelsPerByte; pixel++) {
    if (mask & (0x80 >>> pixel)) {
      surface[first + pixel] = color & LOW_NIBBLE_MASK;
    }
  }
}

export function copyEgaPixelBytes(
  source: Uint8Array,
  destination: Uint8Array,
  sourceOffset: number,
  destinationOffset: number,
  count: number,
): void {
  for (let byte = 0; byte < count; byte++) {
    const from = ((sourceOffset + byte) & WORD_MASK) * EgaLayout.PixelsPerByte;
    const to = ((destinationOffset + byte) & WORD_MASK) * EgaLayout.PixelsPerByte;

    destination.set(source.subarray(from, from + EgaLayout.PixelsPerByte), to);
  }
}

function paintFourColorTile(
  palettes: readonly number[],
  destination: Uint8Array,
  offset: number,
  packed: number,
  palette: number,
): void {
  const first = (offset & WORD_MASK) * EgaLayout.PixelsPerByte;

  for (let pair = 0; pair < 4; pair++) {
    const color =
      requiredAt(palettes, palette + ((packed >>> ((3 - pair) * 2)) & 3)) & LOW_NIBBLE_MASK;

    destination[first + pair * 2] = color;
    destination[first + pair * 2 + 1] = color;
  }
}

/** EgaRenderer owns this subsystem's values and operations. */
export class EgaRenderer {
  constructor(readonly game: GameComponents) {}
  /** A162: select mode 0Dh and initialize the original 40-byte row directory. */
  initializeEgaVideoWorkBuffers(buffers: VideoBuffers): void {
    this.game.renderer.videoMode = VideoMode.Ega & 255;
    buffers.work.fill(0);
    buffers.underlay.fill(0);
    buffers.video.fill(0);

    for (let line = 0; line < EgaLayout.Height; line++) {
      this.game.renderer.rowAddresses[line] = (line * EgaLayout.BytesPerLine) & 65535;
    }
  }

  /** A201: expand tile data directly into the original EGA work/underlay rows. */
  renderEgaRectangleIntoWorkBuffer(buffers: VideoBuffers): void {
    const left = this.game.renderer.clipLeft >>> 2;
    const byteCount =
      ((this.game.renderer.clipRight >>> 2) - left + (this.game.renderer.clipRight & 3 ? 1 : 0)) &
      WORD_MASK;

    this.game.renderer.egaLeftByteOffset = left & 65535;
    this.game.renderer.rectangleWords = byteCount & 65535;
    this.game.renderer.destinationRow =
      (requiredAt(this.game.renderer.rowAddresses, this.game.renderer.clipTop) + left) & 65535;

    for (;;) {
      const mode = this.game.renderer.cacheMode;
      const destination = this.game.renderer.destinationRow;
      const width = this.game.renderer.rectangleWidth;

      if (mode !== 0) {
        copyEgaPixelBytes(buffers.underlay, buffers.work, destination, destination, width);
      } else {
        const first = this.game.renderer.firstTileColumn;
        const cells = ((this.game.renderer.lastTileColumn - first) & BYTE_MASK) + 1;
        const palettes = this.game.renderer.paletteRow;
        const fourColor = (this.game.renderer.rendererFlags & 32) !== 0;

        for (let cell = 0; cell < cells; cell++) {
          const column = (first + cell) & BYTE_MASK;
          const palette = (palettes + cell * 4) & WORD_MASK;
          const target = destination + cell;
          let packed = 0;
          let useFourColors = fourColor;

          if (fourColor) {
            const tileOffset = ((column * 8) & WORD_MASK) | this.game.renderer.tileLine;

            packed = this.game.renderer.readTilePattern(
              this.game.renderer.tilePixels + tileOffset,
              this.game.renderer.patternBank,
            );
          } else {
            const tile = requiredAt(
              this.game.renderer.primaryTiles,
              this.game.renderer.tileRow + column,
            );

            if (tile !== 0) {
              const source = (this.game.renderer.tilePixels + tile * 8) & WORD_MASK;

              packed = this.game.renderer.readTilePattern(
                source + this.game.renderer.tileLine,
                this.game.renderer.patternBank,
              );
            }

            useFourColors = requiredAt(this.game.renderer.tileColorModes, column) !== 0;
          }

          if (packed === 0) {
            paintByte(buffers.work, target, requiredAt(this.game.renderer.palettes, palette));
          } else if (useFourColors) {
            paintFourColorTile(this.game.renderer.palettes, buffers.work, target, packed, palette);
          } else {
            paintByte(buffers.work, target, requiredAt(this.game.renderer.palettes, palette));
            paintByte(
              buffers.work,
              target,
              requiredAt(this.game.renderer.palettes, palette + 3),
              packed,
            );
          }
        }

        copyEgaPixelBytes(buffers.work, buffers.underlay, destination, destination, width);
      }

      const next = (this.game.renderer.clipTop + 1) & BYTE_MASK;

      if (next >= this.game.renderer.clipBottom) {
        return;
      }

      this.game.renderer.clipTop = next & 255;
      this.game.renderer.destinationRow =
        (requiredAt(this.game.renderer.rowAddresses, next) + left) & 65535;
      this.game.renderer.tileLine = next & 7 & 255;

      if (next & 7) {
        continue;
      }

      this.game.renderer.tileRow = (this.game.renderer.tileRow + 40) & 65535;

      if (this.game.renderer.cacheMode & 1) {
        continue;
      }

      const first = this.game.renderer.firstTileColumn;
      const colors = this.game.renderer.colorRow;
      const palettes = this.game.renderer.paletteRow;
      const fourColor = (this.game.renderer.rendererFlags & 32) !== 0;

      this.game.renderer.colorRow = (colors + 40) & 65535;

      for (let cell = 0; cell < (width || 65536); cell++) {
        const column = first + cell;
        const palette = palettes + cell * 4;
        const source = colors + column;

        if (fourColor) {
          const tileSource = this.game.renderer.tileRow - 40 + column;
          const tile = requiredAt(this.game.renderer.primaryTiles, tileSource + 40);

          if (tile !== requiredAt(this.game.renderer.primaryTiles, tileSource)) {
            this.game.renderer.palettes[palette + 1] = (tile >>> 4) & 255;
            this.game.renderer.palettes[palette + 2] = tile & LOW_NIBBLE_MASK & 255;
          }

          const color = requiredAt(this.game.renderer.overlayTiles, source + 40);

          if (color !== requiredAt(this.game.renderer.overlayTiles, source)) {
            this.game.renderer.palettes[palette + 3] = color & 255;
          }
        } else {
          const color = requiredAt(this.game.renderer.overlayTiles, source + 40);

          if (color !== requiredAt(this.game.renderer.overlayTiles, source)) {
            const special = ((this.game.renderer.rendererPhaseAndFlags & 16) >>> 1) & color;

            this.game.renderer.tileColorModes[column] = special & 255;
            this.game.renderer.palettes[palette + 3] = color & (special ^ LOW_NIBBLE_MASK) & 255;
          }
        }
      }

      if (fourColor) {
        this.game.renderer.tilePixels = (this.game.renderer.tilePixels + 320) & 65535;
      }
    }
  }

  /** A486: copy work rows into their visible positions, optionally displaced for a shake. */
  copyEgaRectangleToVideo(buffers: VideoBuffers, verticalOffset: number): void {
    const left = this.game.renderer.clipLeft >>> 2;
    const width =
      ((this.game.renderer.clipRight >>> 2) - left + (this.game.renderer.clipRight & 3 ? 1 : 0)) &
      WORD_MASK;
    let destination =
      (((verticalOffset + this.game.renderer.clipTop) & BYTE_MASK) * EgaLayout.BytesPerLine +
        left) &
      WORD_MASK;

    this.game.renderer.egaLeftByteOffset = left & 65535;
    this.game.renderer.destinationRow = destination & 65535;
    this.game.renderer.rectangleWords = width & 65535;
    const rows = (this.game.renderer.clipBottom - this.game.renderer.clipTop) & BYTE_MASK || 65536;

    for (let row = 0; row < rows; row++) {
      const source =
        requiredAt(
          this.game.renderer.rowAddresses,
          ((this.game.renderer.clipTop * 2 + row * 2) & WORD_MASK) / 2,
        ) + left;

      copyEgaPixelBytes(buffers.work, buffers.video, source, destination, width);
      destination = (destination + EgaLayout.BytesPerLine) & WORD_MASK;
    }
  }

  /** 9583: paint clipped spans with the original EGA-specific sprite color lookup. */
  drawEgaSpans(surface: Uint8Array, spans: readonly SpriteSpan[], layout: SpriteSpanLayout): void {
    const count = layout.rowCount & WORD_MASK;
    const rows = count > 0 && count < 0x8000 ? count : 1;

    for (const span of spans) {
      const left = span.leftPixel & WORD_MASK;
      const right = span.rightPixel & WORD_MASK;
      const first = left >>> 3;
      let bytes = ((right >>> 3) - first) & WORD_MASK;
      let leftMask = ~requiredAt(SPAN_EDGE_MASKS, left & 7) & BYTE_MASK;
      let rightMask = requiredAt(SPAN_EDGE_MASKS, right & 7);

      if (bytes === 0) {
        leftMask &= rightMask;
        rightMask = 0;
        bytes = 1;
      }

      const color = requiredAt(EGA_SPRITE_COLORS, span.paletteIndex & 63);

      for (let row = 0; row < rows; row++) {
        const line = (row === 0 ? 199 : 200) - layout.bottomLine;
        let destination = (requiredAt(this.game.renderer.rowAddresses, line) + first) & WORD_MASK;
        let remaining = bytes;

        if (leftMask !== BYTE_MASK) {
          paintByte(surface, destination, color, leftMask);
          destination = (destination + 1) & WORD_MASK;
          remaining = (remaining - 1) & WORD_MASK;
        }

        if (leftMask === BYTE_MASK || (remaining > 0 && remaining < 0x8000)) {
          for (let byte = 0; byte < remaining; byte++) {
            paintByte(surface, destination, color);
            destination = (destination + 1) & WORD_MASK;
          }
        }

        if (rightMask !== 0) {
          paintByte(surface, destination, color, rightMask);
        }
      }
    }
  }

  /** 816A: scroll by one EGA byte and compact the original 39-byte cached row. */
  scrollEgaWorkBufferRowAddresses(buffers: VideoBuffers): void {
    for (let line = 32; line < EgaLayout.Height; line++) {
      let offset = (requiredAt(this.game.renderer.rowAddresses, line) + 1) & WORD_MASK;

      if (offset > EgaLayout.VisibleBytes) {
        copyEgaPixelBytes(
          buffers.work,
          buffers.work,
          offset,
          EgaLayout.ScrollRestart,
          EgaLayout.ScrollCopyBytes,
        );
        copyEgaPixelBytes(
          buffers.underlay,
          buffers.underlay,
          offset,
          EgaLayout.ScrollRestart,
          EgaLayout.ScrollCopyBytes,
        );
        offset = EgaLayout.ScrollRestart;
      }

      this.game.renderer.rowAddresses[line] = offset & 65535;
    }
  }
}
