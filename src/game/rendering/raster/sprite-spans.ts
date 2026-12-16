import { requiredAt } from '../../encoding.js';
import { EGA_SPRITE_INKS } from './sprite-colours.js';

import { spanPictureLine, type SpriteSpan, type SpriteSpanLayout } from '../sprites/spans.js';
import { lineOffset } from '../video-buffers.js';
import { fillPixels } from '../pixels.js';

/** Fill each clipped span with the colour of its palette index. */
export function drawSpans(
  surface: Uint8Array,
  spans: readonly SpriteSpan[],
  layout: SpriteSpanLayout,
): void {
  for (const span of spans) {
    const color = requiredAt(EGA_SPRITE_INKS, span.paletteIndex);
    const length = span.rightPixel - span.leftPixel;

    for (let row = 0; row < layout.rowCount; row++) {
      fillPixels(surface, lineOffset(spanPictureLine(layout, row)) + span.leftPixel, length, color);
    }
  }
}
