import { spanPictureLine, type SpriteSpan, type SpriteSpanLayout } from '../sprites/spans.js';
import { lineOffset } from '../video-buffers.js';
import { fillPixels } from '../pixels.js';

/** Fill each clipped span with its palette index: a sprite's pixel is the colour it is drawn in. */
export function drawSpans(
  surface: Uint8Array,
  spans: readonly SpriteSpan[],
  layout: SpriteSpanLayout,
): void {
  for (const span of spans) {
    const length = span.rightPixel - span.leftPixel;

    for (let row = 0; row < layout.rowCount; row++) {
      fillPixels(
        surface,
        lineOffset(spanPictureLine(layout, row)) + span.leftPixel,
        length,
        span.paletteIndex,
      );
    }
  }
}
