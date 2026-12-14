import { CGA_SPAN_PATTERNS } from '../../../data/palettes.js';
import { BYTE_MASK, requiredAt } from '../../encoding.js';
import type { WorkRows } from '../work-rows.js';
import type { SpriteSpan, SpriteSpanLayout } from '../sprites/spans.js';

/** A CGA dither pattern is a byte of four pixels; column x takes field x mod 4, left first. */
export function ditherPixel(pattern: number, x: number): number {
  return (pattern >>> (6 - (x & 3) * 2)) & 3;
}

/**
 * Paint each clipped span with its palette index's dither pattern. A stretched row's second line
 * takes the opposite pattern of the first, so neighbouring lines interleave.
 */
export function drawCgaSpans(
  rows: WorkRows,
  destination: Uint8Array,
  spans: readonly SpriteSpan[],
  layout: SpriteSpanLayout,
): void {
  const firstRow = rows.offsetOf(199 - layout.bottomLine);
  const followingRow = layout.rowCount > 1 ? rows.offsetOf(200 - layout.bottomLine) : firstRow;

  for (const span of spans) {
    const patternIndex = ((span.paletteIndex << 1) | (layout.bottomLine & 1)) & BYTE_MASK;
    const patterns = [
      requiredAt(CGA_SPAN_PATTERNS, patternIndex),
      requiredAt(CGA_SPAN_PATTERNS, patternIndex ^ 1),
    ] as const;

    for (let row = 0; row < layout.rowCount; row++) {
      const offset = row === 0 ? firstRow : followingRow;
      const pattern = requiredAt(patterns, row & 1);

      for (let x = span.leftPixel; x < span.rightPixel; x++) {
        destination[offset + x] = ditherPixel(pattern, x);
      }
    }
  }
}
