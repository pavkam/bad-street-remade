import { ArtworkVariant } from '../../../data/artwork-rules.js';
import { VARIANT_FRAME_BOTTOMS } from '../../../data/entity-rules.js';
import { ENTITY_CAPACITY, Facing, FrameState, isUnusedEntityRole } from '../../game-rules.js';
import type { EntityRenderView } from './renderer.js';
import type { Entity } from '../../entities/pool.js';

import type { TileRectangle } from '../tiles.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../../encoding.js';

import type { GameComponents } from '../../components.js';
import type { IndexedBitmap } from '../../../resources.js';
import type { VideoBuffers } from '../video-buffers.js';
import { type GameClock, waitTimerTickChanges } from '../../clock.js';

/** Entity views keep sprite columns and rows with the original's offsets of 12 columns and 50 rows. */
const SPRITE_MARGIN_COLUMNS = 12;
const SPRITE_MARGIN_ROWS = 50;
const PLAYFIELD_COLUMNS = 160;
const PLAYFIELD_ROWS = 200;
/** The last entity slot is the street prop, which is placed from a background region. */
const PROP_SLOT = 4;

/** Two repaint boxes overlap, or touch on the left or top edge, as the original compared them. */
function dirtyBoxesTouch(first: EntityRenderView, second: EntityRenderView): boolean {
  return !(
    first.dirtyLeft >= second.dirtyRight ||
    second.dirtyLeft > first.dirtyRight ||
    first.dirtyTop >= second.dirtyBottom ||
    second.dirtyTop > first.dirtyBottom
  );
}

export interface SceneContinuation {
  advance(): void;
}
export interface SceneFrameEnvironment {
  clock: GameClock;
  playNoise(): Promise<void>;
  present(): void;
}
/** SceneFrames owns this subsystem's values and operations. */
export class SceneFrames {
  constructor(readonly game: GameComponents) {}
  resetDirtyRectangleToEmpty(bounds: TileRectangle): void {
    Object.assign(bounds, { left: 255, right: 0, top: 255, bottom: 0 });
  }

  includeCurrentRectangleInBounds(bounds: TileRectangle): void {
    const clip = this.game.renderer;

    bounds.left = Math.min(bounds.left, clip.clipLeft);
    bounds.right = Math.max(bounds.right, clip.clipRight);
    bounds.top = Math.min(bounds.top, clip.clipTop);
    bounds.bottom = Math.max(bounds.bottom, clip.clipBottom);
  }

  /** Bounds are ordinary cached geometry; matching entries do not cause a redraw. */
  collectChangedEntityRectangles(): void {
    const { entities, renderer } = this.game;

    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      const view = requiredAt(renderer.entityViews, slot);
      const actor = requiredAt(entities.items, slot);
      let changed = 0;
      const record = <Field extends keyof typeof view>(
        field: Field,
        value: (typeof view)[Field],
      ): void => {
        if (view[field] !== value) {
          view[field] = value;
          changed++;
        }
      };

      if (slot === PROP_SLOT && actor.assetVariant === ArtworkVariant.Prop) {
        const anchor = requiredAt(renderer.regions, 0);

        record(
          'previousProjectedX',
          ((renderer.firstBandX >>> 1) | ((requiredAt(renderer.derivedMasks, 0) & 1) << 7)) & 252,
        );
        record('previousY', (anchor.y + 42) % 256);
        record('frame', actor.renderedFrame);
        view.previousRole = view.previousProjectedX === 0 || anchor.y === 0 ? 255 : actor.role;
      } else {
        record('previousRole', actor.role);
        record('previousProjectedX', Math.floor(actor.x / 8) * 4);
        record('previousY', actor.y & 254);
        record('previousFacing', actor.facing);
        const oldFrame = view.frame;

        record('frame', actor.renderedFrame);

        if (slot === 0 && oldFrame !== actor.renderedFrame) {
          view.originCorrection = actor.animationFrame === 12 ? 8 : actor.animationFrame;
        }
      }

      view.dirty = changed;

      if (changed === 0) {
        continue;
      }

      // The old extent is repainted, so the dirty box starts as the view's previous extent.
      view.dirtyLeft = view.left;
      view.dirtyRight = view.right;
      view.dirtyTop = view.top;
      view.dirtyBottom = view.bottom;

      if (isUnusedEntityRole(view.previousRole)) {
        actor.renderedFrame = FrameState.Uninitialized;
        view.frame = 255;
        view.left = 255;
        view.top = 255;
        view.right = 0;
        view.bottom = 0;
      } else {
        this.placeEntityView(view, actor);
      }

      this.widenDirtyBox(view);

      for (let other = slot + 1; other < ENTITY_CAPACITY; other++) {
        const neighbour = requiredAt(renderer.entityViews, other);

        if (neighbour.dirty === 0 || !dirtyBoxesTouch(view, neighbour)) {
          continue;
        }

        view.dirtyLeft = Math.min(view.dirtyLeft, neighbour.dirtyLeft);
        view.dirtyTop = Math.min(view.dirtyTop, neighbour.dirtyTop);
        view.dirtyRight = Math.max(view.dirtyRight, neighbour.dirtyRight);
        view.dirtyBottom = Math.max(view.dirtyBottom, neighbour.dirtyBottom);
        neighbour.dirty = 0;
      }
    }
  }

  /** Where the actor's current frame is drawn, in the byte columns and rows of the original. */
  private placeEntityView(view: EntityRenderView, actor: Entity): void {
    const frame = actor.renderedFrame;
    const origin = view.previousProjectedX;
    const { bearing, width } = this.game.geometry.frameDefinition(frame);
    let left: number;
    let right: number;

    if (actor.facing === Facing.Right) {
      left = (origin + bearing) & BYTE_MASK;
      right = (left + width) & BYTE_MASK;
    } else {
      right =
        (origin + requiredAt(VARIANT_FRAME_BOTTOMS, actor.assetVariant) - bearing) & BYTE_MASK;
      left = (right - width) & BYTE_MASK;
    }

    if (right < left) {
      left = 0;
    }

    view.left = left;
    view.right = right;
    const bottom =
      (view.previousY - this.game.geometry.frameDefinition(frame).top - view.originCorrection) &
      BYTE_MASK;

    view.bottom = bottom;
    view.top = (bottom - this.game.geometry.frameDefinition(frame).bottom) & BYTE_MASK;
  }

  /** Grow the repaint box by the sprite margins and clamp it to the playfield. */
  private widenDirtyBox(view: EntityRenderView): void {
    view.dirtyLeft = Math.max(0, Math.min(view.dirtyLeft, view.left) - SPRITE_MARGIN_COLUMNS);
    view.dirtyRight = Math.min(
      PLAYFIELD_COLUMNS,
      Math.max(0, Math.max(view.dirtyRight, view.right) - SPRITE_MARGIN_COLUMNS),
    );
    view.dirtyTop = Math.max(0, Math.min(view.dirtyTop, view.top) - SPRITE_MARGIN_ROWS);
    const bottom = Math.max(view.dirtyBottom, view.bottom) - SPRITE_MARGIN_ROWS;

    view.dirtyBottom = bottom < 0 || bottom >= PLAYFIELD_ROWS ? PLAYFIELD_ROWS : bottom;
  }

  async shakeSceneAndPlayNoise(
    buffers: VideoBuffers,
    rows: number,
    environment: SceneFrameEnvironment,
  ): Promise<void> {
    this.game.renderer.setCurrentRectangle({
      left: 0,
      right: 160,
      top: 32,
      bottom: (200 - rows) & BYTE_MASK,
    });
    this.game.renderer.flushCurrentRectangle(buffers, rows);
    environment.present();

    if (this.game.audio.soundEnabled) {
      await environment.playNoise();
    } else {
      await waitTimerTickChanges(environment.clock, 1);
    }

    this.game.renderer.clipTop = 32;
    this.game.renderer.clipBottom = 200;
    this.game.renderer.flushCurrentRectangle(buffers, 0);
  }

  async renderEntitySceneAndPaceFrame(
    sprites: readonly IndexedBitmap[],
    buffers: VideoBuffers,
    scene: SceneContinuation,
    environment: SceneFrameEnvironment,
  ): Promise<void> {
    scene.advance();
    this.game.renderer.alignRendererRegionsAndCollectDirtyBits();

    if (this.game.renderer.pendingBounds.top < 32 && this.game.renderer.pendingBounds.bottom < 33) {
      this.game.renderer.setCurrentRectangle({
        left: this.game.renderer.pendingBounds.left,
        right: this.game.renderer.pendingBounds.right,
        top: this.game.renderer.pendingBounds.top,
        bottom: this.game.renderer.pendingBounds.bottom,
      });
      this.game.renderer.renderAndFlushEnabledRectangle(buffers);
      this.resetDirtyRectangleToEmpty(this.game.renderer.pendingBounds);
    }

    this.resetDirtyRectangleToEmpty(this.game.renderer.flushBounds);
    const column = this.game.camera.worldColumn % 256;
    const previous = this.game.renderer.framePulse;

    if (column !== previous) {
      this.game.renderer.framePulse = column & 255;

      if (column >= previous) {
        for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
          if (requiredAt(this.game.renderer.entityViews, entity).left === 255) {
            continue;
          }

          requiredAt(this.game.renderer.entityViews, entity).left =
            Math.max(0, requiredAt(this.game.renderer.entityViews, entity).left - 4) & 255;
          requiredAt(this.game.renderer.entityViews, entity).right =
            (requiredAt(this.game.renderer.entityViews, entity).right - 4) & 255;
          requiredAt(this.game.renderer.entityViews, entity).previousProjectedX =
            (requiredAt(this.game.renderer.entityViews, entity).previousProjectedX - 4) & 255;
        }

        this.game.renderer.scrollVideoWorkBufferRowAddresses(buffers);
      }
    }

    this.collectChangedEntityRectangles();
    this.game.renderer.copyTop = 0;

    for (;;) {
      const bottom = (this.game.renderer.bandBottom - 49) & BYTE_MASK & 254;

      this.game.renderer.copyBottom = (bottom >= 200 ? 200 : bottom) & 255;

      if (requiredAt(this.game.renderer.entityViews, 3).dirty !== 0) {
        this.game.renderer.renderClippedEntityBackgroundRectangle(sprites, buffers, 3);
      }

      if (requiredAt(this.game.renderer.entityViews, 2).dirty !== 0) {
        this.game.renderer.renderClippedEntityBackgroundRectangle(sprites, buffers, 2);
      }

      if (requiredAt(this.game.renderer.entityViews, 1).dirty !== 0) {
        this.game.renderer.renderClippedEntityBackgroundRectangle(sprites, buffers, 1);
      }

      if (requiredAt(this.game.renderer.entityViews, 0).dirty !== 0) {
        this.game.renderer.renderClippedEntityBackgroundRectangle(sprites, buffers, 0);
      }

      if (requiredAt(this.game.renderer.entityViews, 4).dirty !== 0) {
        this.game.renderer.renderClippedEntityBackgroundRectangle(sprites, buffers, 4);
      }

      const top = Math.max(this.game.renderer.pendingBounds.top, this.game.renderer.copyTop);
      const lower = Math.min(
        this.game.renderer.pendingBounds.bottom,
        this.game.renderer.copyBottom,
      );

      this.game.renderer.setCurrentRectangle({
        left: this.game.renderer.pendingBounds.left,
        right: this.game.renderer.pendingBounds.right,
        top,
        bottom: lower,
      });

      if (top <= lower) {
        this.game.renderer.composeEntitySpritesInCurrentRectangle(sprites, buffers);
      }

      while (this.game.renderer.bandBottom !== 255) {
        scene.advance();
        this.game.renderer.alignRendererRegionsAndCollectDirtyBits();
      }

      if (this.game.renderer.copyBottom === 200) {
        break;
      }

      this.game.renderer.copyTop = this.game.renderer.copyBottom & 255;
    }

    this.resetDirtyRectangleToEmpty(this.game.renderer.pendingBounds);
    this.game.renderer.flushAccumulatedSceneRectangle(buffers);

    if (!(this.game.renderer.rendererResponseCount & BYTE_HIGH_BIT)) {
      this.game.renderer.rendererResponseCount = 255;
      await this.shakeSceneAndPlayNoise(buffers, 4, environment);
    }

    await this.game.timing.paceGameFrame(environment.clock);
    this.game.session.stageTimerTickCountdown =
      Math.max(0, this.game.session.stageTimerTickCountdown - 3) & 255;
    this.game.timing.waitCountdown = Math.max(0, this.game.timing.waitCountdown - 3) & 255;
  }
}
