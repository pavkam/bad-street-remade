import { Screen, unitsToPicture } from '../screen.js';
import { SPRITE_ORIGIN } from '../../world/projection.js';
import { requiredAt } from '../../encoding.js';
import type { IndexedBitmap } from '../../../resources.js';
import { TRANSPARENT } from '../palette.js';
import { lineOffset } from '../video-buffers.js';
import { fillPixels } from '../pixels.js';

const PIXELS_PER_COLUMN = Screen.pixelsPerColumn;
const SPRITE_X_ORIGIN = unitsToPicture(SPRITE_ORIGIN.units);
const SPRITE_Y_ORIGIN = SPRITE_ORIGIN.rows;

/** Where a sprite goes and what clips it: across in world units, down in picture lines. */
interface SpriteClip {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface SpritePlacement {
  /** Across, in world units. */
  x: number;
  y: number;
  mirrored: boolean;
  rowCount: 1 | 2;
}

interface SpriteSpan {
  leftPixel: number;
  rightPixel: number;
  paletteIndex: number;
}

interface SpriteSpanLayout {
  /** The picture line the sprite's lowest source row fills, counted upward from the picture's bottom. */
  bottomLine: number;
  /** Lines each source row covers: props stretch to one, characters to two. */
  rowCount: 1 | 2;
}

type SpanPainter = (spans: readonly SpriteSpan[], layout: SpriteSpanLayout) => void;

/** Fill each clipped span with its palette index: a sprite's pixel is the colour it is drawn in. */
export function drawSpans(
  surface: Uint8Array,
  spans: readonly SpriteSpan[],
  layout: SpriteSpanLayout,
): void {
  for (const span of spans) {
    const length = span.rightPixel - span.leftPixel;

    for (let row = 0; row < layout.rowCount; row++) {
      // The picture line a source row fills, counting rows upward from the bottom line.
      const line = Screen.height - 1 - layout.bottomLine + row;

      fillPixels(surface, lineOffset(line) + span.leftPixel, length, span.paletteIndex);
    }
  }
}

export class SpriteRenderer {
  /**
   * Paint an independent image inside `clip`. Its dimensions supply geometry;
   * the `TRANSPARENT` index draws nothing.
   */
  paintSprite(
    image: IndexedBitmap,
    placement: SpritePlacement,
    paint: SpanPainter,
    clip: SpriteClip,
  ): void {
    const left = unitsToPicture(placement.x) - SPRITE_X_ORIGIN;
    const right = left + image.width * PIXELS_PER_COLUMN;
    const clipLeft = Math.max(unitsToPicture(clip.left), left);
    const clipRight = Math.min(unitsToPicture(clip.right), right);

    if (clipLeft >= clipRight) {
      return;
    }

    const rowScale = placement.rowCount;
    const top = placement.y - SPRITE_Y_ORIGIN;
    const firstLine = Math.max(clip.top, top);
    const endLine = Math.min(clip.bottom, top + image.height * rowScale);
    let sourceRow = Math.floor((firstLine - top) / rowScale);

    for (let line = firstLine; line < endLine; line += rowScale, sourceRow++) {
      const spans: SpriteSpan[] = [];
      let x = 0;

      while (x < image.width) {
        const color = requiredAt(image.pixels, sourceRow * image.width + x);
        let end = x + 1;

        while (
          end < image.width &&
          requiredAt(image.pixels, sourceRow * image.width + end) === color
        ) {
          end++;
        }

        if (color !== TRANSPARENT) {
          const spanLeft = placement.mirrored
            ? right - end * PIXELS_PER_COLUMN
            : left + x * PIXELS_PER_COLUMN;
          const spanRight = placement.mirrored
            ? right - x * PIXELS_PER_COLUMN
            : left + end * PIXELS_PER_COLUMN;
          const visibleLeft = Math.max(clipLeft, spanLeft);
          const visibleRight = Math.min(clipRight, spanRight);

          if (visibleLeft < visibleRight) {
            spans.push({ leftPixel: visibleLeft, rightPixel: visibleRight, paletteIndex: color });
          }
        }

        x = end;
      }

      // Rule work-surface-spill (tests/replays/composition-pins.mjs): a doubled line on the last row of
      // the clip also paints the line below it; the original showed it only when a later scroll copied the
      // whole street (death-8-deep frames 722-723), the whole-frame composition shows it at once
      // (tests/replays/composition-exceptions.mjs).
      paint(spans.reverse(), { bottomLine: Screen.lastLine - line, rowCount: rowScale });
    }
  }
}
