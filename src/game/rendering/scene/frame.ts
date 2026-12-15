import { ArtworkVariant } from '../../../data/artwork-rules.js';
import { VARIANT_FRAME_BOTTOMS } from '../../../data/entity-rules.js';
import { ENTITY_CAPACITY, EntityRole, isUnusedEntityRole } from '../../entities/entity-slots.js';
import { Facing, FrameState } from '../../entities/motion-rules.js';
import { composeEntitySprites, repaintEntityFromCache } from './sprite-composition.js';
import {
  EDGE_MASK_CELL,
  EMPTY_BOX,
  type EntityRenderView,
  RESPONSE_IDLE,
  SPRITE_DRAW_ORDER,
  SPRITE_MARGIN_COLUMNS,
  SPRITE_MARGIN_ROWS,
} from './view.js';
import type { Entity } from '../../entities/pool.js';

import type { TileRectangle } from '../tiles.js';
import { BYTE_HIGH_BIT, requiredAt, toByte } from '../../encoding.js';

import type { GameComponents } from '../../components.js';
import type { IndexedBitmap } from '../../../resources.js';
import type { VideoBuffers } from '../video-buffers.js';
import { type GameClock, waitTimerTickChanges } from '../../clock.js';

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
const EVEN_ROW_MASK = 254;

function isShakePending(responseCount: number): boolean {
  return (responseCount & BYTE_HIGH_BIT) === 0;
}

/** One band of the street (a height lane) separates the prop's anchor from its drawn row. */
const PROP_BAND_OFFSET = 42;
/** The prop's column keeps four-unit steps; its page bit (the world's second 256) is the top bit. */
const COLUMN_MASK = 252;
const PAGE_COLUMN_BIT = 128;
/** An entity x of eight scene units is four byte columns of the playfield. */
const SCENE_UNITS_PER_COLUMN = 8;
const COLUMN_UNITS = 4;
/** The camera column is a byte: the street's scroll position repeats every 256 columns. */
const CAMERA_COLUMN_PERIOD = 256;
/**
 * The player's pose 12 sets its origin correction to 8 instead of its frame number (the other
 * frames use the frame number itself).
 */
const PLAYER_POSE_WITH_OWN_ORIGIN = 12;
const PLAYER_POSE_ORIGIN_CORRECTION = 8;

/** The last entity slot is the street prop, which is placed from a background region. */
const PROP_SLOT = 4;

/** What a view remembers of the entity it last drew. */
type DrawnState = Pick<
  EntityRenderView,
  'frame' | 'previousFacing' | 'previousProjectedX' | 'previousRole' | 'previousY'
>;

/** Store the given fields in the view; true when any of them differed. */
function storeDrawnState(view: EntityRenderView, next: Partial<DrawnState>): boolean {
  let changed = false;

  for (const field of Object.keys(next) as (keyof DrawnState)[]) {
    if (view[field] !== next[field]) {
      Object.assign(view, { [field]: next[field] });
      changed = true;
    }
  }

  return changed;
}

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
    Object.assign(bounds, EMPTY_BOX);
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

      view.dirty = this.updateDrawnState(view, actor, slot);

      if (!view.dirty) {
        continue;
      }

      // The old extent is repainted, so the dirty box starts as the view's previous extent.
      view.dirtyLeft = view.left;
      view.dirtyRight = view.right;
      view.dirtyTop = view.top;
      view.dirtyBottom = view.bottom;

      if (isUnusedEntityRole(view.previousRole)) {
        actor.renderedFrame = FrameState.Uninitialized;
        view.frame = FrameState.Uninitialized;
        Object.assign(view, EMPTY_BOX);
      } else {
        this.placeEntityView(view, actor);
      }

      this.widenDirtyBox(view);
      this.mergeTouchingDirtyBoxes(view, slot);
    }
  }

  /**
   * Store what the slot would draw now (its column, row, facing and frame) in its view and report
   * whether any of it changed. The street prop's view takes its column and row from the first
   * artwork cell's owner and leaves its role and facing to the later check; the player's view also
   * takes a new origin correction when its frame changes.
   */
  private updateDrawnState(view: EntityRenderView, actor: Entity, slot: number): boolean {
    const { renderer } = this.game;

    if (slot === PROP_SLOT && actor.assetVariant === ArtworkVariant.Prop) {
      const anchorY = renderer.propAnchorY();

      // The prop stands where the first artwork cell's owner is: its x in four-unit columns, with
      // the page bit as the top bit, and a row one band below the anchor.
      const pageBit = renderer.firstBandPastPage ? PAGE_COLUMN_BIT : 0;
      const changed = storeDrawnState(view, {
        previousProjectedX: ((renderer.firstBandX >>> 1) | pageBit) & COLUMN_MASK,
        previousY: toByte(anchorY + PROP_BAND_OFFSET),
        frame: actor.renderedFrame,
      });

      view.previousRole =
        view.previousProjectedX === 0 || anchorY === 0 ? EntityRole.Unused : actor.role;

      return changed;
    }

    const oldFrame = view.frame;
    const changed = storeDrawnState(view, {
      previousRole: actor.role,
      previousProjectedX: Math.floor(actor.x / SCENE_UNITS_PER_COLUMN) * COLUMN_UNITS,
      previousY: actor.y & EVEN_ROW_MASK,
      previousFacing: actor.facing,
      frame: actor.renderedFrame,
    });

    if (slot === 0 && oldFrame !== actor.renderedFrame) {
      view.originCorrection =
        actor.animationFrame === PLAYER_POSE_WITH_OWN_ORIGIN
          ? PLAYER_POSE_ORIGIN_CORRECTION
          : actor.animationFrame;
    }

    return changed;
  }

  /** A changed view takes in the dirty box of each later changed view it touches, and clears it. */
  private mergeTouchingDirtyBoxes(view: EntityRenderView, slot: number): void {
    const { renderer } = this.game;

    for (let other = slot + 1; other < ENTITY_CAPACITY; other++) {
      const neighbour = requiredAt(renderer.entityViews, other);

      if (!neighbour.dirty || !dirtyBoxesTouch(view, neighbour)) {
        continue;
      }

      view.dirtyLeft = Math.min(view.dirtyLeft, neighbour.dirtyLeft);
      view.dirtyTop = Math.min(view.dirtyTop, neighbour.dirtyTop);
      view.dirtyRight = Math.max(view.dirtyRight, neighbour.dirtyRight);
      view.dirtyBottom = Math.max(view.dirtyBottom, neighbour.dirtyBottom);
      neighbour.dirty = false;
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
    this.game.renderGeometry.prepareEntitiesForRendering();

    // Glyph 255 reads these cells: the tiles of the first four artwork cells, then of cells 10 to 13.
    for (const [slot, record] of renderer.ownerCells.entries()) {
      renderer.primaryTiles[EDGE_MASK_CELL + slot] = record.tile;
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
      renderer.repaintRectangle(buffers);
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

      for (const slot of SPRITE_DRAW_ORDER) {
        if (requiredAt(renderer.entityViews, slot).dirty) {
          repaintEntityFromCache(renderer, sprites, buffers, slot);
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
        composeEntitySprites(renderer, sprites, buffers);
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
      renderer.rendererResponseCount = RESPONSE_IDLE;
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
    const column = this.game.camera.worldColumn % CAMERA_COLUMN_PERIOD;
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

      if (view.left === EMPTY_BOX.left) {
        continue;
      }

      view.left = Math.max(0, view.left - SCROLL_COLUMNS);
      view.right = toByte(view.right - SCROLL_COLUMNS);
      view.previousProjectedX = toByte(view.previousProjectedX - SCROLL_COLUMNS);
    }

    renderer.scrollVideoWorkBufferRows(buffers);
  }
}
