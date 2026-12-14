import { CGA_SPRITE_DITHER } from '../../../data/palettes.js';
import { requiredAt } from '../../encoding.js';
import { lineOffset } from '../video-buffers.js';
import type { SpriteSpan, SpriteSpanLayout } from '../sprites/spans.js';

/**
 * Paint each clipped span with its palette index's dither. A stretched row's second line
 * takes the opposite line of the dither from the first, so neighbouring lines interleave.
 */
export function drawCgaSpans(
  destination: Uint8Array,
  spans: readonly SpriteSpan[],
  layout: SpriteSpanLayout,
): void {
  const firstRow = lineOffset(199 - layout.bottomLine);
  const followingRow = layout.rowCount > 1 ? lineOffset(200 - layout.bottomLine) : firstRow;

  for (const span of spans) {
    const dither = requiredAt(CGA_SPRITE_DITHER, span.paletteIndex);

    for (let row = 0; row < layout.rowCount; row++) {
      const offset = row === 0 ? firstRow : followingRow;
      const pattern = requiredAt(dither, (layout.bottomLine + row) & 1);

      for (let x = span.leftPixel; x < span.rightPixel; x++) {
        destination[offset + x] = requiredAt(pattern, x & 3);
      }
    }
  }
}
