import { requiredAt } from '../../encoding.js';
import { ditherPixel } from './dither.js';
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
      const line = layout.bottomLine + row;

      for (let x = span.leftPixel; x < span.rightPixel; x++) {
        destination[offset + x] = ditherPixel(dither, line, x);
      }
    }
  }
}
