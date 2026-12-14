import { ArtworkVariant } from '../../../data/artwork-rules.js';
import { VARIANT_FRAME_BOTTOMS } from '../../../data/entity-rules.js';
import {
  ENTITY_CAPACITY,
  EntityRole,
  Facing,
  FrameState,
  isUnusedEntityRole,
} from '../../game-rules.js';
import type { EntityRenderView } from './renderer.js';
import type { Entity } from '../../entities/pool.js';

import type { TileRectangle } from '../tiles.js';
import { BYTE_HIGH_BIT, requiredAt, toByte } from '../../encoding.js';
import { EDGE_MASK_CELL } from './renderer.js';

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
/** Palette entries the scene starts each update with (background, then the two foregrounds). */
const SCENE_BACKGROUND_COLOR = 6;
const SCENE_FOREGROUND_A_COLOR = 1;
const SCENE_FOREGROUND_B_COLOR = 0;
/** The edge mask is eight plane cells: the tiles of artwork cells 0 to 3, then cells 10 to 13. */
const EDGE_MASK_CELLS = 8;
const EDGE_MASK_SPLIT = 4;
const EDGE_MASK_GAP = 6;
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

  /**
   * Bounds are ordinary cached geometry; matching entries do not cause a redraw. A changed view is
   * repainted inside its old and new extents widened by the sprite margins. Rules the original
   * shows through this (pinned in tests/composition-rules.test.mjs): repaint-box-miss (a wrapped
   * sprite bottom is outside the box, clear-5 frames 1269, 1310, 1334), repaint-box-parity (a
   * sprite crossing the box top restarts its doubled lines there, death-6-cp1 frame 375) and
   * hud-rows-do-not-scroll (an unchanged sprite's part over the HUD rows keeps its place when the
   * street scrolls, death-9-deep frame 916).
   */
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
        const anchorY = renderer.propAnchorY();

        record(
          'previousProjectedX',
          ((renderer.firstBandX >>> 1) | ((renderer.firstBandPastPage ? 1 : 0) << 7)) & 252,
        );
        record('previousY', (anchorY + 42) % 256);
        record('frame', actor.renderedFrame);
        view.previousRole =
          view.previousProjectedX === 0 || anchorY === 0 ? EntityRole.Unused : actor.role;
      } else {
        record('previousRole', actor.role);
        record('previousProjectedX', Math.floor(actor.x / 8) * 4);
        record('previousY', actor.y & EVEN_ROW_MASK);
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
    const { drawn } = this.game.geometry.frameDefinition(frame);
    const { bearing, width } = drawn;
    let left: number;
    let right: number;

    if (actor.facing === Facing.Right) {
      left = toByte(origin + bearing);
      right = toByte(left + width);
    } else {
      right = toByte(origin + requiredAt(VARIANT_FRAME_BOTTOMS, actor.assetVariant) - bearing);
      left = toByte(right - width);
    }

    if (right < left) {
      left = 0;
    }

    view.left = left;
    view.right = right;
    const bottom = toByte(view.previousY - drawn.bottomInset - view.originCorrection);

    view.bottom = bottom;
    view.top = toByte(bottom - drawn.height);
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
      bottom: toByte(PLAYFIELD_ROWS - rows),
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

  /**
   * One update of the scene: the camera advances, the entity render geometry is derived, and the
   * scene publishes the eight plane bytes the HUD's last tile row reads as its edge mask. The HUD
   * rows are painted with the scene's own palette; `useStagePalette` switches to the stage's.
   */
  private updateScene(): void {
    const { renderer } = this.game;

    this.game.background.advanceCamera();
    renderer.paletteBackground = SCENE_BACKGROUND_COLOR;
    renderer.paletteForegroundA = SCENE_FOREGROUND_A_COLOR;
    renderer.paletteForegroundB = SCENE_FOREGROUND_B_COLOR;
    this.game.renderGeometry.deriveEntityAndBackgroundRenderGeometry();

    // Glyph 255 reads these cells: the tiles of the first four artwork cells, then of cells 10 to 13.
    for (let cell = 0; cell < EDGE_MASK_CELLS; cell++) {
      renderer.primaryTiles[EDGE_MASK_CELL + cell] = requiredAt(
        renderer.ownerCells,
        cell < EDGE_MASK_SPLIT ? cell : cell + EDGE_MASK_GAP,
      ).tile;
    }
  }

  private useStagePalette(): void {
    const { renderer } = this.game;

    renderer.paletteBackground = toByte(renderer.backgroundColor);
    renderer.paletteForegroundA = toByte(renderer.foregroundColorA);
    renderer.paletteForegroundB = toByte(renderer.foregroundColorB);
  }

  async renderEntitySceneAndPaceFrame(
    sprites: readonly IndexedBitmap[],
    buffers: VideoBuffers,
    environment: SceneFrameEnvironment,
  ): Promise<void> {
    const { renderer } = this.game;
    const pending = renderer.pendingBounds;

    this.updateScene();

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

    // The frame is drawn in two bands, the HUD rows and then the street: each pass clips every
    // entity's repaint box to its band. The street band uses the stage's own palette.
    for (const bottom of [HUD_ROWS, PLAYFIELD_ROWS]) {
      renderer.copyBottom = bottom;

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

      if (bottom === HUD_ROWS) {
        this.useStagePalette();
      }

      renderer.copyTop = bottom;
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
      view.right = toByte(view.right - SCROLL_COLUMNS);
      view.previousProjectedX = toByte(view.previousProjectedX - SCROLL_COLUMNS);
    }

    renderer.scrollVideoWorkBufferRows(buffers);
  }
}
