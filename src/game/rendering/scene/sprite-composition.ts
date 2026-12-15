import { ArtworkVariant } from '../../../data/artwork-rules.js';
import { EntityRole } from '../../entities/entity-slots.js';
import { Facing, FrameState } from '../../entities/motion-rules.js';
import { requiredAt, toByte } from '../../encoding.js';
import type { IndexedBitmap } from '../../../resources.js';
import { drawCgaSpans } from '../raster/cga-spans.js';
import type { VideoBuffers } from '../video-buffers.js';
import { HUD_REPAINT_EXTRA_UNITS, type SceneRenderer, STREET_FIRST_LINE } from './renderer.js';
import { SPRITE_DRAW_ORDER, SPRITE_MARGIN_COLUMNS, SPRITE_MARGIN_ROWS } from './view.js';

/** Draw the background of the current rectangle, then every visible entity sprite over it, and copy it to the picture. */
export function composeEntitySprites(
  renderer: SceneRenderer,
  sprites: readonly IndexedBitmap[],
  buffers: VideoBuffers,
): void {
  if (renderer.clipLeft >= renderer.clipRight || renderer.clipTop >= renderer.clipBottom) {
    return;
  }

  const top = renderer.clipTop;

  renderer.drawBackgroundRectangle(buffers);
  renderer.clipTop = top;

  for (const slot of SPRITE_DRAW_ORDER) {
    const view = requiredAt(renderer.entityViews, slot);
    const entity = requiredAt(renderer.game.entities.items, slot);

    if (view.previousRole === EntityRole.Unused || view.frame === FrameState.Uninitialized) {
      continue;
    }

    if (
      Math.max(0, view.left - SPRITE_MARGIN_COLUMNS) >= renderer.clipRight ||
      toByte(view.right - SPRITE_MARGIN_COLUMNS) <= renderer.clipLeft
    ) {
      continue;
    }

    if (
      toByte(view.top - SPRITE_MARGIN_ROWS) >= renderer.clipBottom ||
      toByte(view.bottom - SPRITE_MARGIN_ROWS) <= renderer.clipTop
    ) {
      continue;
    }

    const frame = entity.renderedFrame;
    const rowCount =
      entity.assetVariant === ArtworkVariant.Prop && !renderer.propDoubledLines ? 1 : 2;

    renderer.game.spriteRenderer.paintSprite(
      requiredAt(sprites, frame),
      {
        x: view.right - renderer.game.geometry.frameDefinition(frame).drawn.width,
        y: view.top,
        mirrored: entity.facing !== Facing.Right,
        rowCount,
      },
      (spans, layout) => {
        if (buffers.kind === 'ega') {
          renderer.game.ega.drawEgaSpans(buffers.work, spans, layout);

          return;
        }

        drawCgaSpans(buffers.work, spans, layout);
      },
    );
  }

  if (renderer.flushBounds.right !== 0) {
    renderer.clipBottom = STREET_FIRST_LINE;
  }

  renderer.flushNonemptyRectangleWithinScreenWidth(buffers);
}

/** Repaint an entity's dirty box from the background cache, with every sprite over it. */
export function repaintEntityFromCache(
  renderer: SceneRenderer,
  sprites: readonly IndexedBitmap[],
  buffers: VideoBuffers,
  entity: number,
): void {
  const view = requiredAt(renderer.entityViews, entity);
  const top = Math.max(view.dirtyTop, renderer.copyTop);

  renderer.setCurrentRectangle({
    left: view.dirtyLeft,
    right: toByte(view.dirtyRight + (top < STREET_FIRST_LINE ? HUD_REPAINT_EXTRA_UNITS : 0)),
    top,
    bottom: Math.min(view.dirtyBottom, renderer.copyBottom),
  });
  renderer.backgroundSource = 'cache';
  composeEntitySprites(renderer, sprites, buffers);
  renderer.backgroundSource = 'tiles';
}
