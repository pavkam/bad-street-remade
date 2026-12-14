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
/** The rows above the street, drawn with the HUD, and the rows the frame shake displaces. */
const HUD_ROWS = 32;
const SHAKE_ROWS = 4;
/** A camera step moves the scene by four byte columns. */
const SCROLL_COLUMNS = 4;
/** The scene advances three updates per paced frame. */
const UPDATES_PER_FRAME = 3;
const BAND_BOTTOM_OFFSET = 49;
const EVEN_ROW_MASK = 254;
/** Background repaint order: later entities are painted first so earlier ones end up on top. */
const BACKGROUND_REPAINT_ORDER = [3, 2, 1, 0, 4] as const;

function isShakePending(responseCount: number): boolean {
  return (responseCount & BYTE_HIGH_BIT) === 0;
}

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
    const { renderer } = this.game;

    renderer.setCurrentRectangle({
      left: 0,
      right: PLAYFIELD_COLUMNS,
      top: HUD_ROWS,
      bottom: (PLAYFIELD_ROWS - rows) & BYTE_MASK,
    });
    renderer.flushCurrentRectangle(buffers, rows);
    environment.present();

    if (this.game.audio.soundEnabled) {
      await environment.playNoise();
    } else {
      await waitTimerTickChanges(environment.clock, 1);
    }

    renderer.clipTop = HUD_ROWS;
    renderer.clipBottom = PLAYFIELD_ROWS;
    renderer.flushCurrentRectangle(buffers, 0);
  }

  async renderEntitySceneAndPaceFrame(
    sprites: readonly IndexedBitmap[],
    buffers: VideoBuffers,
    scene: SceneContinuation,
    environment: SceneFrameEnvironment,
  ): Promise<void> {
    const { renderer } = this.game;
    const pending = renderer.pendingBounds;

    scene.advance();
    renderer.alignRendererRegionsAndCollectDirtyBits();

    // Changes that stay inside the HUD rows are drawn before the street is scrolled.
    if (pending.top < HUD_ROWS && pending.bottom <= HUD_ROWS) {
      renderer.setCurrentRectangle(pending);
      renderer.renderAndFlushEnabledRectangle(buffers);
      this.resetDirtyRectangleToEmpty(pending);
    }

    this.resetDirtyRectangleToEmpty(renderer.flushBounds);
    this.followCameraScroll(buffers);
    this.collectChangedEntityRectangles();
    renderer.copyTop = 0;

    // The playfield is drawn in bands: each pass clips every entity's repaint box to the band.
    for (;;) {
      const bottom = (renderer.bandBottom - BAND_BOTTOM_OFFSET) & BYTE_MASK & EVEN_ROW_MASK;

      renderer.copyBottom = bottom >= PLAYFIELD_ROWS ? PLAYFIELD_ROWS : bottom;

      for (const slot of BACKGROUND_REPAINT_ORDER) {
        if (requiredAt(renderer.entityViews, slot).dirty !== 0) {
          renderer.renderClippedEntityBackgroundRectangle(sprites, buffers, slot);
        }
      }

      const top = Math.max(pending.top, renderer.copyTop);
      const lower = Math.min(pending.bottom, renderer.copyBottom);

      renderer.setCurrentRectangle({
        left: pending.left,
        right: pending.right,
        top,
        bottom: lower,
      });

      if (top <= lower) {
        renderer.composeEntitySpritesInCurrentRectangle(sprites, buffers);
      }

      while (renderer.bandBottom !== 255) {
        scene.advance();
        renderer.alignRendererRegionsAndCollectDirtyBits();
      }

      if (renderer.copyBottom === PLAYFIELD_ROWS) {
        break;
      }

      renderer.copyTop = renderer.copyBottom;
    }

    this.resetDirtyRectangleToEmpty(pending);
    renderer.flushAccumulatedSceneRectangle(buffers);

    // A requested shake runs once; a set high bit (255) means none is requested.
    if (isShakePending(renderer.rendererResponseCount)) {
      renderer.rendererResponseCount = 255;
      await this.shakeSceneAndPlayNoise(buffers, SHAKE_ROWS, environment);
    }

    await this.game.timing.paceGameFrame(environment.clock);
    this.game.session.stageTimerTickCountdown = Math.max(
      0,
      this.game.session.stageTimerTickCountdown - UPDATES_PER_FRAME,
    );
    this.game.timing.waitCountdown = Math.max(
      0,
      this.game.timing.waitCountdown - UPDATES_PER_FRAME,
    );
  }

  /** When the camera has moved right, shift every cached view and the work buffer's rows with it. */
  private followCameraScroll(buffers: VideoBuffers): void {
    const { renderer } = this.game;
    const column = this.game.camera.worldColumn % 256;
    const previous = renderer.framePulse;

    if (column === previous) {
      return;
    }

    renderer.framePulse = column;

    if (column < previous) {
      return;
    }

    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      const view = requiredAt(renderer.entityViews, slot);

      if (view.left === 255) {
        continue;
      }

      view.left = Math.max(0, view.left - SCROLL_COLUMNS);
      view.right = (view.right - SCROLL_COLUMNS) & BYTE_MASK;
      view.previousProjectedX = (view.previousProjectedX - SCROLL_COLUMNS) & BYTE_MASK;
    }

    renderer.scrollVideoWorkBufferRowAddresses(buffers);
  }
}
