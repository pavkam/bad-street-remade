import { Screen } from '../screen.js';
import { columnToPicture, SPRITE_ORIGIN } from '../../world/projection.js';
import { requiredAt } from '../../encoding.js';
import type { IndexedBitmap } from '../../../resources.js';
import type { SceneRenderer } from '../scene/renderer.js';
import type { SpanPainter, SpriteSpan } from './spans.js';

const PIXELS_PER_COLUMN = Screen.pixelsPerColumn;
const SPRITE_X_ORIGIN = columnToPicture(SPRITE_ORIGIN.columns);
const SPRITE_Y_ORIGIN = SPRITE_ORIGIN.rows;

export interface SpritePlacement {
  x: number;
  y: number;
  mirrored: boolean;
  rowCount: 1 | 2;
}

/** Paint an independent image. Its dimensions supply geometry; palette zero is transparent. */
/** What the sprite renderer reads of the game: the scene renderer's clip rectangle. */
export interface SpriteRendererContext {
  readonly renderer: Pick<SceneRenderer, 'clipLeft' | 'clipRight' | 'clipTop' | 'clipBottom'>;
}

export class SpriteRenderer {
  constructor(private readonly game: SpriteRendererContext) {}
  paintSprite(image: IndexedBitmap, placement: SpritePlacement, paint: SpanPainter): void {
    const clip = this.game.renderer;
    const left = placement.x * PIXELS_PER_COLUMN - SPRITE_X_ORIGIN;
    const right = left + image.width * PIXELS_PER_COLUMN;
    const clipLeft = Math.max(clip.clipLeft * PIXELS_PER_COLUMN, left);
    const clipRight = Math.min(clip.clipRight * PIXELS_PER_COLUMN, right);

    if (clipLeft >= clipRight) {
      return;
    }

    const rowScale = placement.rowCount;
    const top = placement.y - SPRITE_Y_ORIGIN;
    const firstLine = Math.max(clip.clipTop, top);
    const endLine = Math.min(clip.clipBottom, top + image.height * rowScale);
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

        if (color !== 0) {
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
      // the clip also paints the line below it in the work layer, which is shown only when a later
      // scroll copies the whole street (death-8-deep frames 722-723).
      paint(spans.reverse(), { bottomLine: Screen.lastLine - line, rowCount: rowScale });
    }
  }
}
