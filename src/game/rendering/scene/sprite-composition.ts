import { ActorSize, isSize } from '../../entities/street-room.js';
import { Facing } from '../../entities/motion-rules.js';
import { requiredAt, toByte } from '../../encoding.js';
import type { IndexedBitmap } from '../../../resources.js';
import { drawCgaSpans } from '../raster/cga-spans.js';
import type { VideoBuffers } from '../video-buffers.js';
import { Screen } from '../screen.js';
import { toPixels } from '../../world/projection.js';
import { HUD_REPAINT_EXTRA_UNITS, type SceneRenderer } from './renderer.js';
import { SPRITE_DRAW_ORDER, SPRITE_MARGIN_COLUMNS, SPRITE_MARGIN_ROWS } from './view.js';

/** A sprite row drawn once (a prop without doubled lines) or on two picture lines. */
const SINGLE_LINE = 1;
const DOUBLED_LINE = 2;

/** Draw the background of the current rectangle, then every visible entity sprite over it, and copy it to the picture. */
export function composeEntitySprites(
  renderer: SceneRenderer,
  /** Every pose's bitmap, keyed by `pose.image`. */
  sprites: ReadonlyMap<string, IndexedBitmap>,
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
    const entity = requiredAt(renderer.parts.entities.items, slot);

    if (view.previousRole === undefined || view.pose === undefined) {
      continue;
    }

    if (
      Math.max(0, view.box.left - SPRITE_MARGIN_COLUMNS) >= renderer.clipRight ||
      toByte(view.box.right - SPRITE_MARGIN_COLUMNS) <= renderer.clipLeft
    ) {
      continue;
    }

    if (
      toByte(view.box.top - SPRITE_MARGIN_ROWS) >= renderer.clipBottom ||
      toByte(view.box.bottom - SPRITE_MARGIN_ROWS) <= renderer.clipTop
    ) {
      continue;
    }

    const pose = entity.shownPose;

    if (pose === undefined) {
      throw new RangeError('An entity with a picture to draw has no pose');
    }

    // A pose that draws nothing holds the actor's place only.
    if (pose.image === undefined) {
      continue;
    }

    const bitmap = sprites.get(pose.image);

    if (bitmap === undefined) {
      throw new RangeError(`No picture for sprite ${pose.image}`);
    }

    const rowCount =
      isSize(entity.standing, ActorSize.Prop) && !renderer.propDoubledLines
        ? SINGLE_LINE
        : DOUBLED_LINE;

    renderer.parts.spriteRenderer.paintSprite(
      bitmap,
      {
        x: view.box.right - toPixels(pose.drawn.width),
        y: view.box.top,
        mirrored: entity.facing !== Facing.Right,
        rowCount,
      },
      (spans, layout) => {
        if (buffers.kind === 'ega') {
          renderer.parts.ega.drawEgaSpans(buffers.work, spans, layout);

          return;
        }

        drawCgaSpans(buffers.work, spans, layout);
      },
    );
  }

  if (renderer.flushBounds.right !== 0) {
    renderer.clipBottom = Screen.street.top;
  }

  renderer.flushNonemptyRectangleWithinScreenWidth(buffers);
}

/** Repaint an entity's dirty box from the background cache, with every sprite over it. */
export function repaintEntityFromCache(
  renderer: SceneRenderer,
  sprites: ReadonlyMap<string, IndexedBitmap>,
  buffers: VideoBuffers,
  entity: number,
): void {
  const view = requiredAt(renderer.entityViews, entity);
  const top = Math.max(view.dirtyBox.top, renderer.copyTop);

  renderer.setCurrentRectangle({
    left: view.dirtyBox.left,
    right: toByte(view.dirtyBox.right + (top < Screen.street.top ? HUD_REPAINT_EXTRA_UNITS : 0)),
    top,
    bottom: Math.min(view.dirtyBox.bottom, renderer.copyBottom),
  });
  renderer.backgroundSource = 'cache';
  composeEntitySprites(renderer, sprites, buffers);
  renderer.backgroundSource = 'tiles';
}
