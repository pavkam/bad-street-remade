import { requiredAt } from '../../encoding.js';
import { DITHER_COLUMN_MASK } from './dither.js';
import { CGA_SPRITE_DITHER } from './sprite-colours.js';
import { lineOffset } from '../video-buffers.js';
import { spanPictureLine, type SpriteSpan, type SpriteSpanLayout } from '../sprites/spans.js';

/**
 * Paint each clipped span with its palette index's dither. A stretched row's second line
 * takes the opposite line of the dither from the first, so neighbouring lines interleave.
 */
export function drawCgaSpans(
  destination: Uint8Array,
  spans: readonly SpriteSpan[],
  layout: SpriteSpanLayout,
): void {
  for (const span of spans) {
    const dither = requiredAt(CGA_SPRITE_DITHER, span.paletteIndex);

    for (let row = 0; row < layout.rowCount; row++) {
      const offset = lineOffset(spanPictureLine(layout, row));
      const pattern = requiredAt(dither, (layout.bottomLine + row) & 1);

      for (let x = span.leftPixel; x < span.rightPixel; x++) {
        destination[offset + x] = requiredAt(pattern, x & DITHER_COLUMN_MASK);
      }
    }
  }
}
