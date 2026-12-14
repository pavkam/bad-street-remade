import { CGA_SPAN_PATTERNS, SPAN_EDGE_MASKS } from '../../../data/palettes.js';
import type { WorkRows } from '../work-rows.js';
import type { SpriteSpan, SpriteSpanLayout } from '../sprites/spans.js';

import { BYTE_MASK, requiredAt, WORD_MASK } from '../../encoding.js';

export function drawCgaSpans(
  rows: WorkRows,
  destination: Uint8Array,
  spans: readonly SpriteSpan[],
  layout: SpriteSpanLayout,
): void {
  const firstRow = rows.offsetOf(199 - layout.bottomLine);
  const followingRow = layout.rowCount > 1 ? rows.offsetOf(200 - layout.bottomLine) : firstRow;

  for (const span of spans) {
    const left = span.leftPixel & WORD_MASK;
    const right = span.rightPixel & WORD_MASK;
    const leftByte = left >>> 2;
    const rightByte = right >>> 2;
    let leftMask = requiredAt(SPAN_EDGE_MASKS, (left & 3) * 2);
    let rightMask = requiredAt(SPAN_EDGE_MASKS, (right & 3) * 2);
    let byteCount = (rightByte - leftByte) & WORD_MASK;

    if (byteCount === 0) {
      leftMask |= ~rightMask & BYTE_MASK;
      rightMask = 0;
      byteCount = 1;
    }

    const patternIndex = ((span.paletteIndex << 1) | (layout.bottomLine & 1)) & BYTE_MASK;
    const patterns = [
      requiredAt(CGA_SPAN_PATTERNS, patternIndex),
      requiredAt(CGA_SPAN_PATTERNS, patternIndex ^ 1),
    ] as const;
    const count = layout.rowCount & WORD_MASK;
    const rows = count > 0 && count < 32768 ? count : 1;

    for (let row = 0; row < rows; row++) {
      let offset = ((row === 0 ? firstRow : followingRow) + leftByte) & WORD_MASK;
      let remaining = byteCount;
      const pattern = requiredAt(patterns, row & 1);

      if (leftMask !== 0) {
        destination[offset] = ((destination[offset] ?? 0) & leftMask) | (~leftMask & pattern);
        offset = (offset + 1) & WORD_MASK;
        remaining = (remaining - 1) & WORD_MASK;
      }

      if (leftMask === 0 || (remaining !== 0 && remaining < 32768)) {
        for (let byte = 0; byte < remaining; byte++) {
          destination[offset] = pattern;
          offset = (offset + 1) & WORD_MASK;
        }
      }

      if (rightMask !== 0) {
        destination[offset] = (pattern & rightMask) | (~rightMask & (destination[offset] ?? 0));
      }
    }
  }
}
